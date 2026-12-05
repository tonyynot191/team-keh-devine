import { db } from "@/src/prisma/db";

type ActivityInput = {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: number | null;
  description: string;
  metadata?: Record<string, unknown>;
  platform?: "WEB" | "APP";
};

export async function recordActivity(input: ActivityInput) {
  try {
    await db.orm.public.ActivityLog.create({
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
      metadata: input.metadata
        ? JSON.stringify(input.metadata)
        : null,
      platform: input.platform ?? "WEB",
    });
  } catch (error) {
    console.error("Activity log creation failed:", error);
  }
}