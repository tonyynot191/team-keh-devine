
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

const ALLOWED_CATEGORIES = new Set([
  "GENERAL",
  "BRANDING",
  "USER_MANAGEMENT",
  "ACADEMIC",
  "EVENTS_TICKETING",
  "NOTIFICATIONS",
  "SECURITY",
]);

const SECURITY_RANGES = {
  minimumPasswordLength: [12, 64],
  maxFailedLoginAttempts: [3, 10],
  loginAttemptWindowMinutes: [5, 60],
  loginBlockDurationMinutes: [5, 1440],
  sessionDurationDays: [1, 365],
} as const;

const NOTIFICATION_SETTING_KEYS = new Set([
  "emailNotificationsEnabled",
  "pushNotificationsEnabled",
  "inAppNotificationsEnabled",
  "welcomeEmailsEnabled",
  "accountNotificationsEnabled",
  "eventNotificationsEnabled",
  "ticketNotificationsEnabled",
  "adminNotificationsEnabled",
  "maintenanceNotificationsEnabled",
]);

function validateSecuritySettings(value: Record<string, unknown>) {
  for (const [field, range] of Object.entries(SECURITY_RANGES)) {
    const settingValue = value[field];
    const [minimum, maximum] = range;

    if (
      typeof settingValue !== "number" ||
      !Number.isInteger(settingValue) ||
      settingValue < minimum ||
      settingValue > maximum
    ) {
      return `${field} must be an integer between ${minimum} and ${maximum}.`;
    }
  }

  return null;
}

function validateNotificationSettings(value: Record<string, unknown>) {
  for (const [key, settingValue] of Object.entries(value)) {
    if (!NOTIFICATION_SETTING_KEYS.has(key)) {
      return `Unknown notification setting: ${key}.`;
    }

    if (typeof settingValue !== "boolean") {
      return `${key} must be true or false.`;
    }
  }

  return null;
}

async function getAdmin() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return { authorized: false as const, status: 401 };
  }

  if (user.role !== "ADMIN") {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const };
}

export async function GET() {
  const access = await getAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const rows = await db.orm.public.PlatformSetting.all();

    const settings = rows.map((row) => {
      let value: Record<string, unknown> = {};

      try {
        const parsed: unknown = JSON.parse(row.value);

        if (
          parsed !== null &&
          typeof parsed === "object" &&
          !Array.isArray(parsed)
        ) {
          value = parsed as Record<string, unknown>;
        }
      } catch {
        console.error(
          `Invalid settings JSON for category ${row.category}`
        );
      }

      return {
        id: row.id,
        category: row.category,
        value,
        updatedAt: row.updatedAt,
      };
    });

    return Response.json(
      { success: true, settings },
      { headers }
    );
  } catch (error) {
    console.error("Admin settings retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve platform settings." },
      { status: 500, headers }
    );
  }
}

export async function PUT(request: Request) {
  const access = await getAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const data = await request.json();

    const category =
      typeof data.category === "string"
        ? data.category.trim()
        : "";

    const value: unknown = data.value;

    if (!ALLOWED_CATEGORIES.has(category)) {
      return Response.json(
        { success: false, message: "Invalid settings category." },
        { status: 400, headers }
      );
    }

    if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return Response.json(
        { success: false, message: "Settings value must be a JSON object." },
        { status: 400, headers }
      );
    }

    const settingsValue = value as Record<string, unknown>;

    if (category === "SECURITY") {
      const validationError = validateSecuritySettings(settingsValue);

      if (validationError) {
        return Response.json(
          { success: false, message: validationError },
          { status: 400, headers }
        );
      }
    }

    if (category === "NOTIFICATIONS") {
      const validationError =
        validateNotificationSettings(settingsValue);

      if (validationError) {
        return Response.json(
          { success: false, message: validationError },
          { status: 400, headers }
        );
      }
    }

    const serializedValue = JSON.stringify(value);

    if (serializedValue.length > 50000) {
      return Response.json(
        { success: false, message: "Settings data is too large." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.PlatformSetting
      .where({ category })
      .first();

    if (existing) {
      await db.orm.public.PlatformSetting
        .where({ id: existing.id })
        .update({ value: serializedValue });
    } else {
      await db.orm.public.PlatformSetting.create({
        category,
        value: serializedValue,
      });
    }

    const saved = await db.orm.public.PlatformSetting
      .where({ category })
      .first();

    return Response.json(
      {
        success: true,
        message: "Platform settings saved successfully.",
        setting: saved
          ? {
              id: saved.id,
              category: saved.category,
              value: JSON.parse(saved.value),
              updatedAt: saved.updatedAt,
            }
          : null,
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin settings save error:", error);

    return Response.json(
      { success: false, message: "Unable to save platform settings." },
      { status: 500, headers }
    );
  }
}
