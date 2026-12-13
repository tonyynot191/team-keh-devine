import "server-only";

import { db } from "@/src/prisma/db";

export type SecuritySettings = {
  minimumPasswordLength: number;
  maxFailedLoginAttempts: number;
  loginAttemptWindowMinutes: number;
  loginBlockDurationMinutes: number;
  sessionDurationDays: number;
};

const defaultSettings: SecuritySettings = {
  minimumPasswordLength: 12,
  maxFailedLoginAttempts: 5,
  loginAttemptWindowMinutes: 15,
  loginBlockDurationMinutes: 15,
  sessionDurationDays: 365,
};

const ranges = {
  minimumPasswordLength: [12, 64],
  maxFailedLoginAttempts: [3, 10],
  loginAttemptWindowMinutes: [5, 60],
  loginBlockDurationMinutes: [5, 1440],
  sessionDurationDays: [1, 365],
} as const;

function validNumber(
  value: unknown,
  minimum: number,
  maximum: number
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
  );
}

export async function getSecuritySettings(): Promise<SecuritySettings> {
  try {
    const record = await db.orm.public.PlatformSetting
      .where({ category: "SECURITY" })
      .first();

    if (!record) {
      return { ...defaultSettings };
    }

    const parsed: unknown = JSON.parse(record.value);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return { ...defaultSettings };
    }

    const saved = parsed as Record<string, unknown>;

    return {
      minimumPasswordLength: validNumber(
        saved.minimumPasswordLength,
        ...ranges.minimumPasswordLength
      )
        ? saved.minimumPasswordLength
        : defaultSettings.minimumPasswordLength,

      maxFailedLoginAttempts: validNumber(
        saved.maxFailedLoginAttempts,
        ...ranges.maxFailedLoginAttempts
      )
        ? saved.maxFailedLoginAttempts
        : defaultSettings.maxFailedLoginAttempts,

      loginAttemptWindowMinutes: validNumber(
        saved.loginAttemptWindowMinutes,
        ...ranges.loginAttemptWindowMinutes
      )
        ? saved.loginAttemptWindowMinutes
        : defaultSettings.loginAttemptWindowMinutes,

      loginBlockDurationMinutes: validNumber(
        saved.loginBlockDurationMinutes,
        ...ranges.loginBlockDurationMinutes
      )
        ? saved.loginBlockDurationMinutes
        : defaultSettings.loginBlockDurationMinutes,

      sessionDurationDays: validNumber(
        saved.sessionDurationDays,
        ...ranges.sessionDurationDays
      )
        ? saved.sessionDurationDays
        : defaultSettings.sessionDurationDays,
    };
  } catch (error) {
    console.error("Unable to load security settings:", error);
    return { ...defaultSettings };
  }
}
