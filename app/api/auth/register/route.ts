
import { db } from "@/src/prisma/db";
import { createSession } from "@/lib/auth/session";
import { getSecuritySettings } from "@/lib/auth/security-settings";
import { createNotification } from "@/lib/notifications";
import bcrypt from "bcryptjs";
type UserManagementSettings = {
  registrationEnabled?: boolean;
  usernameRequired?: boolean;
  studentRegistrationEnabled?: boolean;
};

export async function POST(request: Request) {
  try {
    const platform = request.headers.get("x-team-keh-client") === "app" ? "APP" : "WEB";
    const body = await request.json();
        const savedSettings = await db.orm.public.PlatformSetting
      .where({ category: "USER_MANAGEMENT" })
      .first();

    let userSettings: UserManagementSettings = {};

    if (savedSettings) {
      try {
        const parsed: unknown = JSON.parse(savedSettings.value);

        if (
          parsed !== null &&
          typeof parsed === "object" &&
          !Array.isArray(parsed)
        ) {
          userSettings = parsed as UserManagementSettings;
        }
      } catch {
        console.error("Invalid USER_MANAGEMENT settings JSON.");
      }
    }

    const registrationEnabled =
      userSettings.registrationEnabled !== false;

    const studentRegistrationEnabled =
      userSettings.studentRegistrationEnabled !== false;

    if (!registrationEnabled || !studentRegistrationEnabled) {
      return Response.json(
        {
          success: false,
          message: "Student registration is currently unavailable.",
        },
        { status: 403 }
      );
    }

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    const username = body.username
      ? String(body.username).trim().toLowerCase()
      : null;
          if (userSettings.usernameRequired && !username) {
      return Response.json(
        {
          success: false,
          message: "A username is required to create an account.",
        },
        { status: 400 }
      );
    }

    if (!name || !email || !password) {
      return Response.json(
        {
          success: false,
          
          message: "Name, email and password are required.",
        },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const securitySettings = await getSecuritySettings();

    if (
      password.length < securitySettings.minimumPasswordLength ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return Response.json(
        {
          success: false,
          message: "Password must be at least ${securitySettings.minimumPasswordLength} characters and no more than 72 bytes.",
        },
        { status: 400 }
      );
    }

    if (username && !/^[a-z0-9_]{3,20}$/.test(username)) {
      return Response.json(
        {
          success: false,
          message: "Username must be 3 to 20 characters using letters, numbers or underscores.",
        },
        { status: 400 }
      );
    }

    const existingUser = await db.orm.public.User
      .where({ email })
      .first();

    if (existingUser) {
      return Response.json(
        {
          success: false,
          message: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    if (username) {
      const existingUsername = await db.orm.public.User
        .where({ username })
        .first();

      if (existingUsername) {
        return Response.json(
          {
            success: false,
            message: "This username is already taken.",
          },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await db.orm.public.User.create({
      name,
      email,
      username,
      passwordHash,
      role: "STUDENT",
      updatedAt: new Date(),
    });

    await createSession(user.id, platform);

    try {
      await createNotification({
        userId: user.id,
        title: "Welcome to Team Keh & Devine!",
        message: `Welcome${user.name ? `, ${user.name}` : ""}! Your account has been created successfully. Explore the platform and enjoy its features.`,
        type: "ACCOUNT",
        link: "/dashboard",
        welcomeEmail: true,
      });
    } catch (notificationError) {
      console.error(
        "Welcome notification creation error:",
        notificationError
      );
    }

return Response.json(
      {
        success: true,
        message: "Your account has been created successfully.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    return Response.json(
      {
        success: false,
        message: "Registration could not be completed.",
      },
      { status: 500 }
    );
  }
}
