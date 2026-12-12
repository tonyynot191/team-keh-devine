import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/src/prisma/db";
import { getSecuritySettings } from "@/lib/auth/security-settings";

type SessionPlatform = "WEB" | "APP";

const COOKIE_NAMES: Record<SessionPlatform, string> = {
  WEB: "team-keh-session",
  APP: "team-keh-app-session",
};

const WEB_ABSOLUTE_SESSION_DAYS = 90;
const APP_INACTIVITY_SESSION_DAYS = 365;
const APP_ABSOLUTE_SESSION_DAYS = 3650;
const RENEWAL_INTERVAL_MINUTES = 15;

function createToken() {
  return randomBytes(32).toString("base64url");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

export async function createSession(
  userId: number,
  platform: SessionPlatform = "WEB"
) {
  const now = new Date();

  const settings = platform === "WEB"
    ? await getSecuritySettings()
    : null;

  const inactivityDays = platform === "APP"
    ? APP_INACTIVITY_SESSION_DAYS
    : settings!.sessionDurationDays;

  const absoluteDays = platform === "APP"
    ? APP_ABSOLUTE_SESSION_DAYS
    : WEB_ABSOLUTE_SESSION_DAYS;

  const expiresAt = addDays(now, inactivityDays);
  const absoluteExpiresAt = addDays(now, absoluteDays);
  const token = createToken();

  await db.orm.public.UserSession.create({
    tokenHash: hashToken(token),
    userId,
    platform,
    lastUsedAt: now,
    expiresAt,
    absoluteExpiresAt,
  });

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAMES[platform], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function verifySession(
  platform: SessionPlatform = "WEB"
): Promise<{ userId: number } | null> {
  const cookieStore = await cookies();
  const cookieName = COOKIE_NAMES[platform];
  const token = cookieStore.get(cookieName)?.value;

  if (!token) return null;

  try {
    const now = new Date();
    const tokenHash = hashToken(token);

    const session = await db.orm.public.UserSession
      .where({ tokenHash, platform })
      .where((item) => item.revokedAt.isNull())
      .where((item) => item.expiresAt.gt(now))
      .where((item) => item.absoluteExpiresAt.gt(now))
      .first();

    if (!session) {
      cookieStore.delete(cookieName);
      return null;
    }

    const userId = Number(session.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      cookieStore.delete(cookieName);
      return null;
    }

    const shouldRenew =
      now.getTime() - new Date(session.lastUsedAt).getTime() >=
      RENEWAL_INTERVAL_MINUTES * 60 * 1000;

    if (shouldRenew) {
      const inactivityDays = platform === "APP"
        ? APP_INACTIVITY_SESSION_DAYS
        : (await getSecuritySettings()).sessionDurationDays;

      const inactivityExpiry = addDays(now, inactivityDays);
      const absoluteExpiry = new Date(session.absoluteExpiresAt);

      const renewedExpiry =
        inactivityExpiry < absoluteExpiry
          ? inactivityExpiry
          : absoluteExpiry;

      await db.orm.public.UserSession
        .where({ id: session.id, tokenHash, platform })
        .where((item) => item.revokedAt.isNull())
        .update({
          lastUsedAt: now,
          expiresAt: renewedExpiry,
        });

            // Cookie renewal is handled separately in a Route Handler.
      // Server Components cannot modify cookies during rendering.
    }

    return { userId };
  } catch (error) {
    console.error(`${platform} session verification error:`, error);
    return null;
  }
}

export async function deleteSession(
  platform: SessionPlatform = "WEB"
) {
  const cookieStore = await cookies();
  const cookieName = COOKIE_NAMES[platform];
  const token = cookieStore.get(cookieName)?.value;

  try {
    if (token) {
      await db.orm.public.UserSession
        .where({ tokenHash: hashToken(token), platform })
        .where((item) => item.revokedAt.isNull())
        .update({ revokedAt: new Date() });
    }
  } finally {
    cookieStore.delete(cookieName);
  }
}
