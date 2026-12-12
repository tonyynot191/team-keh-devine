import { db } from "@/src/prisma/db";
import { createSession } from "@/lib/auth/session";
import {
  getLoginRateLimit,
  recordFailedLogin,
  clearLoginAttempts,
} from "@/lib/auth/rate-limit";
import bcrypt from "bcryptjs";

const noStoreHeaders = {
  "Cache-Control": "no-store, private",
};

export async function POST(request: Request) {
  try {
    const platform = request.headers.get("x-team-keh-client") === "app" ? "APP" : "WEB";
    const body = await request.json();

    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return Response.json(
        {
          success: false,
          message: "Email and password are required.",
        },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return Response.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 400, headers: noStoreHeaders }
      );
    }

    // Check whether this email is temporarily blocked.
    const rateLimit = await getLoginRateLimit(email);

    if (rateLimit.blocked) {
      return Response.json(
        {
          success: false,
          message: "Too many failed login attempts. Please try again later.",
        },
        {
          status: 429,
          headers: {
            ...noStoreHeaders,
            "Retry-After": String(rateLimit.retryAfter),
          },
        }
      );
    }

    const user = await db.orm.public.User
      .where({ email })
      .first();

    const passwordMatches =
      user && user.isActive
        ? await bcrypt.compare(password, user.passwordHash)
        : false;

    if (!passwordMatches || !user) {
      await recordFailedLogin(email);

      return Response.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        {
          status: 401,
          headers: noStoreHeaders,
        }
      );
    }

    // Clear failed attempts after successful authentication.
    await clearLoginAttempts(email);

    await createSession(user.id, platform);

    return Response.json(
      {
        success: true,
        message: "Login successful.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role,
        },
      },
      {
        headers: noStoreHeaders,
      }
    );
  } catch (error) {
    console.error("Login error:", error);

    return Response.json(
      {
        success: false,
        message: "Login could not be completed.",
      },
      {
        status: 500,
        headers: noStoreHeaders,
      }
    );
  }
}