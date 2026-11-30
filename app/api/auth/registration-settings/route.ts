import { db } from "@/src/prisma/db";

export async function GET() {
  try {
    const savedSettings = await db.orm.public.PlatformSetting
      .where({ category: "USER_MANAGEMENT" })
      .first();

    const defaults = {
      registrationEnabled: true,
      studentRegistrationEnabled: true,
      usernameRequired: false,
    };

    if (!savedSettings) {
      return Response.json({
        success: true,
        settings: defaults,
      });
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(savedSettings.value);
    } catch {
      return Response.json(
        {
          success: false,
          message: "Registration settings could not be loaded.",
        },
        { status: 500 }
      );
    }

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return Response.json(
        {
          success: false,
          message: "Registration settings are invalid.",
        },
        { status: 500 }
      );
    }

    const settings = parsed as Record<string, unknown>;

    return Response.json({
      success: true,
      settings: {
        registrationEnabled:
          typeof settings.registrationEnabled === "boolean"
            ? settings.registrationEnabled
            : defaults.registrationEnabled,
        studentRegistrationEnabled:
          typeof settings.studentRegistrationEnabled === "boolean"
            ? settings.studentRegistrationEnabled
            : defaults.studentRegistrationEnabled,
        usernameRequired:
          typeof settings.usernameRequired === "boolean"
            ? settings.usernameRequired
            : defaults.usernameRequired,
      },
    });
  } catch (error) {
    console.error("Registration settings error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to load registration settings.",
      },
      { status: 500 }
    );
  }
}