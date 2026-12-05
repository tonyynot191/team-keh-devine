import "server-only";

import { createHmac } from "node:crypto";
import { db } from "@/src/prisma/db";
import { getSecuritySettings } from "@/lib/auth/security-settings";

function hashIdentifier(email: string) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is missing or too short.");
  }

  return (
    "email:" +
    createHmac("sha256", secret)
      .update(email.trim().toLowerCase())
      .digest("hex")
  );
}

export async function getLoginRateLimit(email: string) {
  const identifier = hashIdentifier(email);

  const record = await db.orm.public.LoginAttempt
    .where({ identifier })
    .first();

  if (
    record?.blockedUntil &&
    record.blockedUntil.getTime() > Date.now()
  ) {
    return {
      blocked: true,
      retryAfter: Math.max(
        1,
        Math.ceil(
          (record.blockedUntil.getTime() - Date.now()) / 1000
        )
      ),
    };
  }

  return {
    blocked: false,
    retryAfter: 0,
  };
}

export async function recordFailedLogin(email: string) {
  const identifier = hashIdentifier(email);
  const settings = await getSecuritySettings();

  const windowMinutes = settings.loginAttemptWindowMinutes;
  const maxAttempts = settings.maxFailedLoginAttempts;
  const blockMinutes = settings.loginBlockDurationMinutes;

  const plan = db.raw.sql`
    INSERT INTO "LoginAttempt"
      (
        "identifier",
        "attempts",
        "windowStartedAt",
        "blockedUntil",
        "createdAt",
        "updatedAt"
      )
    VALUES
      (
        ${identifier},
        1,
        NOW(),
        NULL,
        NOW(),
        NOW()
      )
    ON CONFLICT ("identifier")
    DO UPDATE SET
      "attempts" = CASE
        WHEN "LoginAttempt"."windowStartedAt"
          <= NOW() - (${windowMinutes} * INTERVAL '1 minute')
        THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,

      "windowStartedAt" = CASE
        WHEN "LoginAttempt"."windowStartedAt"
          <= NOW() - (${windowMinutes} * INTERVAL '1 minute')
        THEN NOW()
        ELSE "LoginAttempt"."windowStartedAt"
      END,

      "blockedUntil" = CASE
        WHEN "LoginAttempt"."windowStartedAt"
          <= NOW() - (${windowMinutes} * INTERVAL '1 minute')
        THEN NULL
        WHEN "LoginAttempt"."attempts" + 1 >= ${maxAttempts}
        THEN NOW() + (${blockMinutes} * INTERVAL '1 minute')
        ELSE "LoginAttempt"."blockedUntil"
      END,

      "updatedAt" = NOW()
  `.affectedCount().build();

  await db.execute(plan);
}

export async function clearLoginAttempts(email: string) {
  const identifier = hashIdentifier(email);

  const plan = db.raw.sql`
    DELETE FROM "LoginAttempt"
    WHERE "identifier" = ${identifier}
  `.affectedCount().build();

  await db.execute(plan);
}