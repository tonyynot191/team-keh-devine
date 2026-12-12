import { db } from "@/src/prisma/db";

export async function isWebsiteStudioEnabled(): Promise<boolean> {
  const setting = await db.orm.public.PlatformSetting
    .where({ category: "GENERAL" })
    .first();

  // Existing installations without this setting remain enabled.
  if (!setting) return true;

  try {
    const value: unknown = JSON.parse(setting.value);

    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return (value as Record<string, unknown>).websiteStudioEnabled !== false;
    }

    return true;
  } catch {
    // Malformed settings must not accidentally lock out the Studio.
    return true;
  }
}
