
import "server-only";

import { db } from "@/src/prisma/db";
import { getFirebaseMessaging } from "@/lib/push/firebase-admin";

type SendPushNotificationInput = {
  notificationId: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  link: string | null;
};

type PushDeliveryResult = {
  attempted: number;
  accepted: number;
  failed: number;
  skipped: number;
};

type DeliveryRecord = {
  id: number;
  deviceId: number;
  token: string;
};

const BATCH_SIZE = 500;

function isInvalidDeviceError(code?: string): boolean {
  return (
    code === "messaging/invalid-registration-token" ||
    code === "messaging/registration-token-not-registered"
  );
}

function safeErrorMessage(message?: string): string {
  return (message || "Firebase could not send this notification.")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .slice(0, 1000);
}

async function updateDelivery(
  deliveryId: number,
  data: {
    status: string;
    attempts: number;
    lastAttemptAt: Date | null;
    deliveredAt: Date | null;
    failedAt: Date | null;
    providerMessageId?: string | null;
    error?: string | null;
  }
): Promise<void> {
  try {
    await db.orm.public.NotificationDelivery
      .where({ id: deliveryId })
      .update(data);
  } catch (error) {
    console.error("Push delivery record update failed:", error);
  }
}

export async function sendPushNotification(
  input: SendPushNotificationInput
): Promise<PushDeliveryResult> {
  const result: PushDeliveryResult = {
    attempted: 0,
    accepted: 0,
    failed: 0,
    skipped: 0,
  };

  try {
    const devices = await db.orm.public.NotificationDevice
      .where({
        userId: input.userId,
        isActive: true,
      })
      .all();

    if (devices.length === 0) {
      await db.orm.public.NotificationDelivery.create({
        notificationId: input.notificationId,
        updatedAt: new Date(),
        deviceId: null,
        channel: "PUSH",
        provider: "FIREBASE",
        status: "SKIPPED",
        attempts: 0,
        lastAttemptAt: null,
        deliveredAt: null,
        failedAt: null,
        error: "No active push devices are registered.",
      });

      result.skipped = 1;
      return result;
    }

    const deliveries: DeliveryRecord[] = [];

    for (const device of devices) {
      try {
        const delivery =
          await db.orm.public.NotificationDelivery.create({
            notificationId: input.notificationId,
            updatedAt: new Date(),
            deviceId: device.id,
            channel: "PUSH",
            provider: "FIREBASE",
            status: "PENDING",
            attempts: 0,
            lastAttemptAt: null,
            deliveredAt: null,
            failedAt: null,
            error: null,
          });

        const token =
          typeof device.token === "string"
            ? device.token.trim()
            : "";

        // Firebase Installation IDs are not FCM registration tokens.
        if (
          !token ||
          token.length < 20 ||
          token.length > 4096
        ) {
          await updateDelivery(delivery.id, {
            status: "SKIPPED",
            attempts: 0,
            lastAttemptAt: null,
            deliveredAt: null,
            failedAt: null,
            error:
              "This device has no valid FCM registration token. Re-register it for push notifications.",
          });

          result.skipped += 1;
          continue;
        }

        deliveries.push({
          id: delivery.id,
          deviceId: device.id,
          token,
        });
      } catch (error) {
        console.error("Firebase device processing failed:", error);
        result.failed += 1;
      }
    }

    if (deliveries.length === 0) {
      return result;
    }

    let messaging;

    try {
      messaging = getFirebaseMessaging();
    } catch (error) {
      console.error("Firebase messaging initialization failed:", error);

      const failedAt = new Date();

      await Promise.all(
        deliveries.map((delivery) =>
          updateDelivery(delivery.id, {
            status: "FAILED",
            attempts: 0,
            lastAttemptAt: null,
            deliveredAt: null,
            failedAt,
            error: "Firebase push service could not be initialized.",
          })
        )
      );

      result.failed += deliveries.length;
      return result;
    }

        const data = {
      notificationId: String(input.notificationId),
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link ?? "/dashboard/notifications",
    };

    // Send only FCM registration tokens.
    for (
      let index = 0;
      index < deliveries.length;
      index += BATCH_SIZE
    ) {
      const batch = deliveries.slice(
        index,
        index + BATCH_SIZE
      );

      const attemptedAt = new Date();

      result.attempted += batch.length;

      try {
        const response = await messaging.sendEachForMulticast({
          tokens: batch.map((delivery) => delivery.token),
          data,
        });

        for (
          let i = 0;
          i < response.responses.length;
          i++
        ) {
          const deviceDelivery = batch[i];
          const sendResponse = response.responses[i];

          if (sendResponse.success) {
            await updateDelivery(deviceDelivery.id, {
              status: "ACCEPTED",
              attempts: 1,
              lastAttemptAt: attemptedAt,
              deliveredAt: null,
              failedAt: null,
              providerMessageId: sendResponse.messageId ?? null,
              error: null,
            });

            result.accepted += 1;
            continue;
          }

          const errorCode = sendResponse.error?.code;
          const errorMessage = safeErrorMessage(
            sendResponse.error?.message
          );

          console.error("Firebase individual push diagnostic:", {
            identifierType: "TOKEN",
            errorCode: errorCode ?? "UNKNOWN",
            errorMessage,
          });

          await updateDelivery(deviceDelivery.id, {
            status: "FAILED",
            attempts: 1,
            lastAttemptAt: attemptedAt,
            deliveredAt: null,
            failedAt: attemptedAt,
            error: errorMessage,
          });

          result.failed += 1;

          if (isInvalidDeviceError(errorCode)) {
            try {
              await db.orm.public.NotificationDevice
                .where({
                  id: deviceDelivery.deviceId,
                  userId: input.userId,
                })
                .update({
                  isActive: false,
                });
            } catch (error) {
              console.error(
                "Unable to deactivate invalid push device:",
                error
              );
            }
          }
        }
      } catch (error) {
        const firebaseError = error as {
          code?: string;
          message?: string;
        };

        console.error("Firebase push batch diagnostic:", {
          identifierType: "TOKEN",
          errorCode: firebaseError?.code ?? "UNKNOWN",
          errorMessage: safeErrorMessage(firebaseError?.message),
        });

        const failedAt = new Date();

        for (const delivery of batch) {
          await updateDelivery(delivery.id, {
            status: "FAILED",
            attempts: 1,
            lastAttemptAt: attemptedAt,
            deliveredAt: null,
            failedAt,
            error: "Firebase push request failed.",
          });

          result.failed += 1;
        }
      }
    }

    return result;
  } catch (error) {
    console.error("Push notification processing failed:", error);
    return result;
  }
}

