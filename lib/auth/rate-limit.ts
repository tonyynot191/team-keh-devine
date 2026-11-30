import "server-only";

import { createHmac } from "node:crypto";
import { db } from "@/src/prisma/db";

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;
const BLOCK_MINUTES = 15;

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
          <= NOW() - INTERVAL '15 minutes'
        THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,

      "windowStartedAt" = CASE
        WHEN "LoginAttempt"."windowStartedAt"
          <= NOW() - INTERVAL '15 minutes'
        THEN NOW()
        ELSE "LoginAttempt"."windowStartedAt"
      END,

      "blockedUntil" = CASE
        WHEN "LoginAttempt"."windowStartedAt"
          <= NOW() - INTERVAL '15 minutes'
        THEN NULL
        WHEN "LoginAttempt"."attempts" + 1 >= 5
        THEN NOW() + INTERVAL '15 minutes'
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