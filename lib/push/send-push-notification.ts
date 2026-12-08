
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
  token: string | null;
  fid: string | null;
};

const BATCH_SIZE = 500;

function isInvalidTokenError(code?: string): boolean {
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

    // Create an individual delivery record for each device.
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

        const record: DeliveryRecord = {
          id: delivery.id,
          deviceId: device.id,
          token: device.token,
          fid: device.fid,
        };

        if (!record.fid && !record.token) {
          await updateDelivery(delivery.id, {
            status: "SKIPPED",
            attempts: 0,
            lastAttemptAt: null,
            deliveredAt: null,
            failedAt: null,
            error: "Device has no valid Firebase registration identifier.",
          });

          result.skipped += 1;
          continue;
        }

        deliveries.push(record);
      } catch (error) {
        console.error(
          `Unable to create push delivery record for device ${device.id}:`,
          error
        );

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

    const fidDeliveries = deliveries.filter(
      (delivery) => Boolean(delivery.fid)
    );

    const tokenDeliveries = deliveries.filter(
      (delivery) => !delivery.fid && Boolean(delivery.token)
    );

    const notification = {
      title: input.title,
      body: input.message,
    };

    const data = {
      notificationId: String(input.notificationId),
      type: input.type,
      link: input.link ?? "",
    };

    // Process FID registrations and legacy tokens separately.
    const deliveryGroups = [
      { deliveries: fidDeliveries, method: "FID" as const },
      { deliveries: tokenDeliveries, method: "TOKEN" as const },
    ];

    for (const group of deliveryGroups) {
      const groupDeliveries = group.deliveries;

      for (
        let index = 0;
        index < groupDeliveries.length;
        index += BATCH_SIZE
      ) {
        const batch = groupDeliveries.slice(
          index,
          index + BATCH_SIZE
        );

        const attemptedAt = new Date();

        result.attempted += batch.length;

        try {
          const response =
            group.method === "FID"
              ? await messaging.sendEachForMulticast({
                  fids: batch.map((delivery) => delivery.fid!),
                  notification,
                  data,
                })
              : await messaging.sendEachForMulticast({
                  tokens: batch.map((delivery) => delivery.token!),
                  notification,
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
                providerMessageId:
                  sendResponse.messageId ?? null,
                error: null,
              });

              result.accepted += 1;
              continue;
            }

            const errorCode = sendResponse.error?.code;
            const errorMessage = safeErrorMessage(
              sendResponse.error?.message
            );

            await updateDelivery(deviceDelivery.id, {
              status: "FAILED",
              attempts: 1,
              lastAttemptAt: attemptedAt,
              deliveredAt: null,
              failedAt: attemptedAt,
              error: errorMessage,
            });

            result.failed += 1;

            // Only deactivate legacy tokens for confirmed
            // invalid-token errors. FID error handling is
            // intentionally kept separate.
            if (
              group.method === "TOKEN" &&
              isInvalidTokenError(errorCode)
            ) {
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
          console.error(
            `Firebase ${group.method} push batch failed:`,
            error
          );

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
    }

    return result;
  } catch (error) {
    console.error("Push notification processing failed:", error);
    return result;
  }
}
