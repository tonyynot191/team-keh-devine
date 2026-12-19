
import "server-only";

import { db } from "@/src/prisma/db";
import { isEmailConfigured, sendEmail } from "@/lib/email/resend";
import { createNotificationEmail } from "@/lib/email/templates";
import { sendPushNotification } from "@/lib/push/send-push-notification";

export type NotificationType =
  | "GENERAL"
  | "ACCOUNT"
  | "EVENT"
  | "TICKET"
  | "ADMIN"
  | "MAINTENANCE";

type CreateNotificationInput = {
  userId: number;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string | null;
  welcomeEmail?: boolean;
};

type NotificationPreferences = {
  emailNotificationsEnabled?: boolean;
  pushNotificationsEnabled?: boolean;
  inAppNotificationsEnabled?: boolean;
  welcomeEmailsEnabled?: boolean;
  accountNotificationsEnabled?: boolean;
  eventNotificationsEnabled?: boolean;
  ticketNotificationsEnabled?: boolean;
  adminNotificationsEnabled?: boolean;
  maintenanceNotificationsEnabled?: boolean;
};

const PREFERENCE_BY_TYPE: Partial<
  Record<NotificationType, keyof NotificationPreferences>
> = {
  ACCOUNT: "accountNotificationsEnabled",
  EVENT: "eventNotificationsEnabled",
  TICKET: "ticketNotificationsEnabled",
  ADMIN: "adminNotificationsEnabled",
  MAINTENANCE: "maintenanceNotificationsEnabled",
};

const ALLOWED_NOTIFICATION_TYPES: NotificationType[] = [
  "GENERAL",
  "ACCOUNT",
  "EVENT",
  "TICKET",
  "ADMIN",
  "MAINTENANCE",
];

async function getPlatformNotificationPreferences(): Promise<NotificationPreferences> {
  const setting = await db.orm.public.PlatformSetting
    .where({ category: "NOTIFICATIONS" })
    .first();

  if (!setting) return {};

  try {
    const parsed: unknown = JSON.parse(setting.value);

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      throw new Error("Invalid notification settings format.");
    }

    return parsed as NotificationPreferences;
  } catch {
    throw new Error("Platform notification settings could not be read.");
  }
}

function getCategoryPreference(
  type: NotificationType
): keyof NotificationPreferences | undefined {
  return PREFERENCE_BY_TYPE[type];
}

async function recordEmailDelivery(input: {
  notificationId: number;
  email: string | null;
  name: string | null;
  title: string;
  message: string;
  link: string | null;
}): Promise<void> {
  const now = new Date();

  let delivery: { id: number };

  try {
    delivery = await db.orm.public.NotificationDelivery.create({
      notificationId: input.notificationId,
      updatedAt: new Date(),
      channel: "EMAIL",
      provider: "RESEND",
      status: "PENDING",
      attempts: 0,
      lastAttemptAt: null,
      deliveredAt: null,
      failedAt: null,
      error: null,
    });
  } catch (error) {
    console.error("Unable to create email delivery record:", error);
    return;
  }

  const updateDelivery = async (data: {
    status: string;
    attempts: number;
    lastAttemptAt: Date | null;
    deliveredAt: Date | null;
    failedAt: Date | null;
    providerMessageId?: string | null;
    error?: string | null;
  }) => {
    try {
      await db.orm.public.NotificationDelivery
        .where({ id: delivery.id })
        .update(data);
    } catch (error) {
      console.error("Unable to update email delivery record:", error);
    }
  };

  if (!input.email) {
    await updateDelivery({
      status: "SKIPPED",
      attempts: 0,
      lastAttemptAt: null,
      deliveredAt: null,
      failedAt: null,
      error: "The account does not have an email address.",
    });
    return;
  }

  if (!isEmailConfigured()) {
    await updateDelivery({
      status: "SKIPPED",
      attempts: 0,
      lastAttemptAt: null,
      deliveredAt: null,
      failedAt: null,
      error: "Email service is not configured.",
    });
    return;
  }

  try {
    const emailContent = createNotificationEmail({
      name: input.name,
      title: input.title,
      message: input.message,
      link: input.link,
    });

    const result = await sendEmail({
      to: input.email,
      subject: input.title,
      html: emailContent.html,
      text: emailContent.text,
    });

    if (result.success) {
      await updateDelivery({
        status: "ACCEPTED",
        attempts: 1,
        lastAttemptAt: now,
        deliveredAt: null,
        failedAt: null,
        providerMessageId: result.messageId,
        error: null,
      });
    } else {
      await updateDelivery({
        status: "FAILED",
        attempts: 1,
        lastAttemptAt: now,
        deliveredAt: null,
        failedAt: new Date(),
        error: result.reason,
      });
    }
  } catch (error) {
    console.error("Notification email processing failed:", error);

    await updateDelivery({
      status: "FAILED",
      attempts: 1,
      lastAttemptAt: now,
      deliveredAt: null,
      failedAt: new Date(),
      error: "Email processing failed.",
    });
  }
}

export async function createNotification(
  input: CreateNotificationInput
) {
  const {
    userId,
    title,
    message,
    type = "GENERAL",
    link = null,
    welcomeEmail = false,
  } = input;

  if (
    !Number.isSafeInteger(userId) ||
    userId < 1 ||
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 200 ||
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 5000
  ) {
    throw new Error("Invalid notification details.");
  }

  if (!ALLOWED_NOTIFICATION_TYPES.includes(type)) {
    throw new Error("Invalid notification type.");
  }

  if (
    link !== null &&
    (
      typeof link !== "string" ||
      link.length > 500 ||
      !link.startsWith("/") ||
      link.startsWith("//") ||
      link.includes("\\") ||
      /[\u0000-\u001F\u007F]/.test(link)
    )
  ) {
    throw new Error("Notification links must be internal paths.");
  }

  const [
    platformPreferences,
    userPreferences,
  ] = await Promise.all([
    getPlatformNotificationPreferences(),
    db.orm.public.UserNotificationPreference
      .where({ userId })
      .first(),
  ]);

  const categoryKey = getCategoryPreference(type);

  const platformCategoryAllowed =
    !categoryKey || platformPreferences[categoryKey] !== false;

  const userCategoryAllowed =
    !categoryKey || userPreferences?.[categoryKey] !== false;

  // Each delivery channel is evaluated independently.
  const inAppAllowed =
    platformPreferences.inAppNotificationsEnabled !== false &&
    platformCategoryAllowed &&
    userCategoryAllowed &&
    userPreferences?.inAppNotificationsEnabled !== false;

  const emailCategoryAllowed = welcomeEmail
    ? (
        platformPreferences.welcomeEmailsEnabled !== false &&
        userPreferences?.welcomeEmailsEnabled !== false
      )
    : platformCategoryAllowed && userCategoryAllowed;

  const emailAllowed =
    platformPreferences.emailNotificationsEnabled === true &&
    userPreferences?.emailNotificationsEnabled === true &&
    emailCategoryAllowed;

  const pushAllowed =
    platformPreferences.pushNotificationsEnabled === true &&
    userPreferences?.pushNotificationsEnabled === true &&
    platformCategoryAllowed &&
    userCategoryAllowed;

  // A push-only notification must still be created.
  if (!inAppAllowed && !emailAllowed && !pushAllowed) {
    return null;
  }

  const account = emailAllowed
    ? await db.orm.public.User.where({ id: userId }).first()
    : null;

  const notification = await db.orm.public.Notification.create({
    userId,
    title: title.trim(),
    message: message.trim(),
    _type: type,
    link,
    isVisibleInApp: inAppAllowed,
    isRead: false,
    readAt: null,
  });

  // Process enabled channels independently so one delivery
  // failure does not prevent another channel from running.
  const deliveryTasks: Promise<unknown>[] = [];

  if (emailAllowed) {
    deliveryTasks.push(
      recordEmailDelivery({
        notificationId: notification.id,
        email: account?.email ?? null,
        name: account?.name ?? null,
        title: title.trim(),
        message: message.trim(),
        link,
      })
    );
  }

  if (pushAllowed) {
    deliveryTasks.push(
      sendPushNotification({
        notificationId: notification.id,
        userId,
        title: title.trim(),
        message: message.trim(),
        type,
        link,
      })
    );
  }

  const deliveryResults = await Promise.allSettled(deliveryTasks);

  for (const result of deliveryResults) {
    if (result.status === "rejected") {
      console.error(
        "Notification channel processing failed:",
        result.reason
      );
    }
  }

  return notification;
}

type NotifyActiveUsersInput = {
  excludeUserId: number;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string | null;
};

async function notifyRecipients(
  recipients: Array<{ id: number }>,
  input: Omit<NotifyActiveUsersInput, "excludeUserId">
) {
  const batchSize = 25;
  let failed = 0;

  for (let index = 0; index < recipients.length; index += batchSize) {
    const batch = recipients.slice(index, index + batchSize);

    const results = await Promise.allSettled(
      batch.map((account) =>
        createNotification({
          userId: account.id,
          title: input.title,
          message: input.message,
          type: input.type ?? "ADMIN",
          link: input.link ?? null,
        })
      )
    );

    failed += results.filter(
      (result) => result.status === "rejected"
    ).length;
  }

  if (failed > 0) {
    console.error(
      `Notification delivery: ${failed} recipient(s) failed.`
    );
  }

  return {
    attempted: recipients.length,
    failed,
  };
}

export async function notifyActiveUsers(
  input: NotifyActiveUsersInput
) {
  const users = await db.orm.public.User.all();

  const recipients = users.filter(
    (account) =>
      account.isActive && account.id !== input.excludeUserId
  );

  return notifyRecipients(recipients, input);
}

export async function notifyAdministrators(
  input: NotifyActiveUsersInput
) {
  const users = await db.orm.public.User.all();

  const recipients = users.filter(
    (account) =>
      account.isActive &&
      account.role === "ADMIN" &&
      account.id !== input.excludeUserId
  );

  return notifyRecipients(recipients, {
    ...input,
    type: input.type ?? "TICKET",
  });
}
