import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { recordActivity } from "@/lib/activity-logs";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

const STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "PUBLISHED",
  "PAUSED",
  "REJECTED",
] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getText(value: unknown, max: number, required = false) {
  if (value === null && !required) return null;
  if (typeof value !== "string") return undefined;

  const result = value.trim();

  if ((!result && required) || result.length > max) return undefined;

  return result || null;
}

function getUrl(value: unknown, required = false) {
  const valueText = getText(value, 2000, required);

  if (valueText === undefined || valueText === null) return valueText;

  if (!/^(https:\/\/|http:\/\/|\/uploads\/)/i.test(valueText)) {
    return undefined;
  }

  return valueText;
}

function getDate(value: unknown): Date | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return undefined;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please log in first." },
      { status: 401, headers }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: 403, headers }
    );
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid advertisement ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!isObject(body)) {
      return Response.json(
        { success: false, message: "Invalid advertisement details." },
        { status: 400, headers }
      );
    }

    const allowed = [
      "businessName",
      "title",
      "category",
      "description",
      "imageUrl",
      "targetUrl",
      "contactPhone",
      "contactEmail",
      "startsAt",
      "endsAt",
      "sortOrder",
      "status",
    ];

    if (
      Object.keys(body).length === 0 ||
      Object.keys(body).some((key) => !allowed.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Invalid update fields." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.BusinessAd
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Business advertisement not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      businessName?: string;
      title?: string;
      category?: string;
      description?: string;
      imageUrl?: string;
      targetUrl?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      startsAt?: Date | null;
      endsAt?: Date | null;
      sortOrder?: number;
      status?: string;
      approvedAt?: Date | null;
      publishedAt?: Date | null;
    } = {};

    const textFields = {
      businessName: 200,
      title: 200,
      category: 100,
      description: 5000,
      contactPhone: 50,
      contactEmail: 254,
    } as const;

    for (const [field, max] of Object.entries(textFields)) {
      if (!(field in body)) continue;

      const required = [
        "businessName",
        "title",
        "category",
        "description",
      ].includes(field);

      const value = getText(body[field], max, required);

      if (value === undefined || (required && !value)) {
        return Response.json(
          { success: false, message: `Invalid ${field}.` },
          { status: 400, headers }
        );
      }

      Object.assign(updates, { [field]: value });
    }

    if ("imageUrl" in body) {
      const imageUrl = getUrl(body.imageUrl, true);

      if (!imageUrl) {
        return Response.json(
          { success: false, message: "A valid advertisement image URL is required." },
          { status: 400, headers }
        );
      }

      updates.imageUrl = imageUrl;
    }

    if ("targetUrl" in body) {
      const targetUrl = getUrl(body.targetUrl);

      if (targetUrl === undefined) {
        return Response.json(
          { success: false, message: "Invalid destination URL." },
          { status: 400, headers }
        );
      }

      updates.targetUrl = targetUrl;
    }

    for (const field of ["startsAt", "endsAt"] as const) {
      if (!(field in body)) continue;

      const value = getDate(body[field]);

      if (value === undefined) {
        return Response.json(
          { success: false, message: `Invalid ${field} date.` },
          { status: 400, headers }
        );
      }

      updates[field] = value;
    }

    const finalStartsAt =
      "startsAt" in updates ? updates.startsAt : existing.startsAt;

    const finalEndsAt =
      "endsAt" in updates ? updates.endsAt : existing.endsAt;

    if (
      finalStartsAt &&
      finalEndsAt &&
      new Date(finalEndsAt) <= new Date(finalStartsAt)
    ) {
      return Response.json(
        { success: false, message: "The end date must be later than the start date." },
        { status: 400, headers }
      );
    }

    if ("sortOrder" in body) {
      if (
        typeof body.sortOrder !== "number" ||
        !Number.isSafeInteger(body.sortOrder) ||
        body.sortOrder < 0
      ) {
        return Response.json(
          { success: false, message: "Display order must be a non-negative whole number." },
          { status: 400, headers }
        );
      }

      updates.sortOrder = body.sortOrder;
    }

    if ("status" in body) {
      const nextStatus = body.status;

      if (
        typeof nextStatus !== "string" ||
        !STATUSES.includes(nextStatus as typeof STATUSES[number])
      ) {
        return Response.json(
          { success: false, message: "Invalid advertisement status." },
          { status: 400, headers }
        );
      }

      const currentStatus = existing.status;

      const transitions: Record<string, string[]> = {
        DRAFT: ["PENDING_APPROVAL"],
        PENDING_APPROVAL: ["DRAFT", "APPROVED", "REJECTED"],
        APPROVED: ["DRAFT", "PUBLISHED", "REJECTED"],
        PUBLISHED: ["PAUSED"],
        PAUSED: ["PUBLISHED", "DRAFT"],
        REJECTED: ["DRAFT"],
      };

      if (!transitions[currentStatus]?.includes(nextStatus)) {
        return Response.json(
          {
            success: false,
            message: `Cannot change an advertisement from ${currentStatus} to ${nextStatus}.`,
          },
          { status: 400, headers }
        );
      }

      if (nextStatus === "PUBLISHED" && !existing.approvedAt) {
        return Response.json(
          { success: false, message: "This advertisement must be approved before publication." },
          { status: 400, headers }
        );
      }

      updates.status = nextStatus;

      if (nextStatus === "APPROVED") {
        updates.approvedAt = new Date();
      }

      if (nextStatus === "PUBLISHED") {
        updates.publishedAt = existing.publishedAt || new Date();
      }

      if (nextStatus === "REJECTED" || nextStatus === "DRAFT") {
        updates.approvedAt = null;
        updates.publishedAt = null;
      }
    }

    await db.orm.public.BusinessAd.where({ id }).update(updates);

    const ad = await db.orm.public.BusinessAd
      .where({ id })
      .first();

    const finalStatus = updates.status ?? existing.status;

    const action =
      existing.status !== finalStatus
        ? `BUSINESS_AD_${finalStatus}`
        : "BUSINESS_AD_UPDATED";

    await recordActivity({
      userId: user.id,
      action,
      entityType: "BUSINESS_AD",
      entityId: id,
      description: `Updated business advertisement: ${ad?.title ?? existing.title}`,
      metadata: {
        previousStatus: existing.status,
        status: finalStatus,
      },
    });

    return Response.json(
      {
        success: true,
        message: "Business advertisement updated successfully.",
        ad,
      },
      { headers }
    );
  } catch (error) {
    console.error("Update business ad error:", error);

    return Response.json(
      { success: false, message: "Unable to update business advertisement." },
      { status: 500, headers }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please log in first." },
      { status: 401, headers }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: 403, headers }
    );
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid advertisement ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.BusinessAd
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Business advertisement not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.BusinessAd.where({ id }).delete();

    await recordActivity({
      userId: user.id,
      action: "BUSINESS_AD_DELETED",
      entityType: "BUSINESS_AD",
      entityId: id,
      description: `Deleted business advertisement: ${existing.title}`,
      metadata: { businessName: existing.businessName },
    });

    return Response.json(
      { success: true, message: "Business advertisement deleted." },
      { headers }
    );
  } catch (error) {
    console.error("Delete business ad error:", error);

    return Response.json(
      { success: false, message: "Unable to delete business advertisement." },
      { status: 500, headers }
    );
  }
}
