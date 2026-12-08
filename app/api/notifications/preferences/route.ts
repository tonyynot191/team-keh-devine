
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "no-store, private",
};

const DEFAULT_PREFERENCES = {
  emailNotificationsEnabled: false,
  pushNotificationsEnabled: false,
  inAppNotificationsEnabled: true,
  welcomeEmailsEnabled: true,
  accountNotificationsEnabled: true,
  eventNotificationsEnabled: true,
  ticketNotificationsEnabled: true,
  adminNotificationsEnabled: true,
  maintenanceNotificationsEnabled: true,
};

type PreferenceKey = keyof typeof DEFAULT_PREFERENCES;

function validatePreferences(value: unknown): {
  valid: boolean;
  updates: Partial<Record<PreferenceKey, boolean>>;
} {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return { valid: false, updates: {} };
  }

  const input = value as Record<string, unknown>;
  const updates: Partial<Record<PreferenceKey, boolean>> = {};

  for (const key of Object.keys(DEFAULT_PREFERENCES) as PreferenceKey[]) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      if (typeof input[key] !== "boolean") {
        return { valid: false, updates: {} };
      }

      updates[key] = input[key];
    }
  }

  const allowedKeys = new Set(Object.keys(DEFAULT_PREFERENCES));

  if (Object.keys(input).some((key) => !allowedKeys.has(key))) {
    return { valid: false, updates: {} };
  }

  return { valid: true, updates };
}

function serializePreferences(
  preferences: {
    emailNotificationsEnabled: boolean;
    pushNotificationsEnabled: boolean;
    inAppNotificationsEnabled: boolean;
    welcomeEmailsEnabled: boolean;
    accountNotificationsEnabled: boolean;
    eventNotificationsEnabled: boolean;
    ticketNotificationsEnabled: boolean;
    adminNotificationsEnabled: boolean;
    maintenanceNotificationsEnabled: boolean;
  }
) {
  return {
    emailNotificationsEnabled: preferences.emailNotificationsEnabled,
    pushNotificationsEnabled: preferences.pushNotificationsEnabled,
    inAppNotificationsEnabled: preferences.inAppNotificationsEnabled,
    welcomeEmailsEnabled: preferences.welcomeEmailsEnabled,
    accountNotificationsEnabled: preferences.accountNotificationsEnabled,
    eventNotificationsEnabled: preferences.eventNotificationsEnabled,
    ticketNotificationsEnabled: preferences.ticketNotificationsEnabled,
    adminNotificationsEnabled: preferences.adminNotificationsEnabled,
    maintenanceNotificationsEnabled: preferences.maintenanceNotificationsEnabled,
  };
}

export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please sign in to continue." },
      { status: 401, headers }
    );
  }

  try {
    const existing = await db.orm.public.UserNotificationPreference
      .where({ userId: user.id })
      .first();

    if (existing) {
      return Response.json(
        {
          success: true,
          preferences: serializePreferences(existing),
        },
        { headers }
      );
    }

    const created = await db.orm.public.UserNotificationPreference.create({
      userId: user.id,
        updatedAt: new Date(),
      ...DEFAULT_PREFERENCES,
    });

    return Response.json(
      {
        success: true,
        preferences: serializePreferences(created),
      },
      { headers }
    );
  } catch (error) {
    console.error("Notification preferences retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve notification preferences." },
      { status: 500, headers }
    );
  }
}

export async function PUT(request: Request) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please sign in to continue." },
      { status: 401, headers }
    );
  }

  try {
    const body = await request.json();
    const validation = validatePreferences(body?.preferences);

    if (!validation.valid) {
      return Response.json(
        { success: false, message: "Invalid notification preferences." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.UserNotificationPreference
      .where({ userId: user.id })
      .first();

    if (existing) {
      if (Object.keys(validation.updates).length > 0) {
        await db.orm.public.UserNotificationPreference
          .where({ userId: user.id })
          .update(validation.updates);
      }
    } else {
      await db.orm.public.UserNotificationPreference.create({
        userId: user.id,
        updatedAt: new Date(),
        ...DEFAULT_PREFERENCES,
        ...validation.updates,
      });
    }

    const saved = await db.orm.public.UserNotificationPreference
      .where({ userId: user.id })
      .first();

    if (!saved) {
      throw new Error("Saved preferences could not be retrieved.");
    }

    return Response.json(
      {
        success: true,
        message: "Notification preferences saved successfully.",
        preferences: serializePreferences(saved),
      },
      { headers }
    );
  } catch (error) {
    console.error("Notification preferences save error:", error);

    return Response.json(
      { success: false, message: "Unable to save notification preferences." },
      { status: 500, headers }
    );
  }
}
