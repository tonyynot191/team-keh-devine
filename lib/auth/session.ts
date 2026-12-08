
import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/src/prisma/db";
import { getSecuritySettings } from "@/lib/auth/security-settings";

const COOKIE_NAME = "team-keh-session";

const ABSOLUTE_SESSION_DAYS = 90;
const RENEWAL_INTERVAL_MINUTES = 15;

function createToken() {
  return randomBytes(32).toString("base64url");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Create a separate database-backed session for each device.
export async function createSession(userId: number) {
  const settings = await getSecuritySettings();
  const now = new Date();

  const expiresAt = new Date(
    now.getTime() +
      settings.sessionDurationDays * 24 * 60 * 60 * 1000
  );

  const absoluteExpiresAt = new Date(
    now.getTime() +
      ABSOLUTE_SESSION_DAYS * 24 * 60 * 60 * 1000
  );

  const token = createToken();

  await db.orm.public.UserSession.create({
    tokenHash: hashToken(token),
    userId,
    platform: "WEB",
    lastUsedAt: now,
    expiresAt,
    absoluteExpiresAt,
  });

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

// Verify and renew the current device session.
export async function verifySession(): Promise<{
  userId: number;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const now = new Date();
    const tokenHash = hashToken(token);

    const session = await db.orm.public.UserSession
      .where({ tokenHash })
      .where((item) => item.revokedAt.isNull())
      .where((item) => item.expiresAt.gt(now))
      .where((item) => item.absoluteExpiresAt.gt(now))
      .first();

    if (!session) {
      cookieStore.delete(COOKIE_NAME);
      return null;
    }

    const userId = Number(session.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      cookieStore.delete(COOKIE_NAME);
      return null;
    }


    const renewalThreshold =
      RENEWAL_INTERVAL_MINUTES * 60 * 1000;

    const shouldRenew =
      now.getTime() - new Date(session.lastUsedAt).getTime() >=
      renewalThreshold;

    if (shouldRenew) {
    const settings = await getSecuritySettings();
      const inactivityExpiry = new Date(
        now.getTime() +
          settings.sessionDurationDays * 24 * 60 * 60 * 1000
      );

      const absoluteExpiry = new Date(session.absoluteExpiresAt);

      const renewedExpiry =
        inactivityExpiry < absoluteExpiry
          ? inactivityExpiry
          : absoluteExpiry;

      await db.orm.public.UserSession
        .where({
          id: session.id,
          tokenHash,
        })
        .where((item) => item.revokedAt.isNull())
        .update({
          lastUsedAt: now,
          expiresAt: renewedExpiry,
        });

      cookieStore.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: renewedExpiry,
      });
    }

    return { userId };
  } catch (error) {
    console.error("Session verification error:", error);
    return null;
  }
}

// Revoke only the current device session.
export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  try {
    if (token) {
      await db.orm.public.UserSession
        .where({ tokenHash: hashToken(token) })
        .where((item) => item.revokedAt.isNull())
        .update({
          revokedAt: new Date(),
        });
    }
  } finally {
    cookieStore.delete(COOKIE_NAME);
  }
}

