import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { recordActivity } from "@/lib/activity-logs";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);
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
        { success: false, message: "Invalid accommodation ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!isObject(body)) {
      return Response.json(
        { success: false, message: "Invalid accommodation details." },
        { status: 400, headers }
      );
    }

    const allowed = [
      "title", "slug", "type", "location", "address",
      "description", "facilities", "photoUrls",
      "rentAmountNaira", "paymentPeriod", "availabilityStatus",
      "status", "contactName", "contactPhone", "contactEmail",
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

    const existing = await db.orm.public.Accommodation
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Accommodation listing not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      title?: string;
      slug?: string;
      type?: string;
      location?: string;
      address?: string | null;
      description?: string;
      facilities?: string | null;
      photoUrls?: string | null;
      rentAmountKobo?: number | null;
      paymentPeriod?: string | null;
      availabilityStatus?: string;
      status?: string;
      contactName?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      publishedAt?: Date | null;
    } = {};

    const textFields = {
      title: 200,
      type: 100,
      location: 200,
      address: 500,
      description: 10000,
      facilities: 5000,
      paymentPeriod: 50,
      contactName: 150,
      contactPhone: 50,
      contactEmail: 254,
    } as const;

    for (const [field, max] of Object.entries(textFields)) {
      if (!(field in body)) continue;

      const value = body[field];

      if (field === "title" || field === "type" ||
          field === "location" || field === "description") {
        if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
          return Response.json(
            { success: false, message: `${field} is required and must be within its length limit.` },
            { status: 400, headers }
          );
        }

        Object.assign(updates, { [field]: value.trim() });
      } else {
        if (value !== null && typeof value !== "string") {
          return Response.json(
            { success: false, message: `${field} must be text or null.` },
            { status: 400, headers }
          );
        }

        if (typeof value === "string" && value.trim().length > max) {
          return Response.json(
            { success: false, message: `${field} is too long.` },
            { status: 400, headers }
          );
        }

        Object.assign(updates, {
          [field]: typeof value === "string" ? value.trim() || null : null,
        });
      }
    }

    if ("slug" in body || "title" in body) {
      const requestedSlug =
        typeof body.slug === "string"
          ? body.slug.trim()
          : updates.title
            ? slugify(updates.title)
            : existing.slug;

      const slug = slugify(requestedSlug);

      if (!slug) {
        return Response.json(
          { success: false, message: "A valid URL slug is required." },
          { status: 400, headers }
        );
      }

      const duplicate = await db.orm.public.Accommodation
        .where({ slug })
        .first();

      if (duplicate && duplicate.id !== id) {
        return Response.json(
          { success: false, message: "Another listing already uses this URL slug." },
          { status: 409, headers }
        );
      }

      updates.slug = slug;
    }

    if ("photoUrls" in body) {
      if (body.photoUrls === null) {
        updates.photoUrls = null;
      } else if (
        Array.isArray(body.photoUrls) &&
        body.photoUrls.length <= 20 &&
        body.photoUrls.every(
          (photo) =>
            typeof photo === "string" &&
            photo.length <= 2000 &&
            /^(https:\/\/|http:\/\/|\/uploads\/)/i.test(photo)
        )
      ) {
        updates.photoUrls = JSON.stringify(body.photoUrls);
      } else {
        return Response.json(
          { success: false, message: "Invalid photo URLs." },
          { status: 400, headers }
        );
      }
    }

    if ("rentAmountNaira" in body) {
      const amount = body.rentAmountNaira;

      if (
        amount !== null &&
        (typeof amount !== "number" ||
          !Number.isSafeInteger(amount) ||
          amount < 0 ||
          amount > 1000000000)
      ) {
        return Response.json(
          { success: false, message: "Rent must be a valid non-negative naira amount." },
          { status: 400, headers }
        );
      }

      updates.rentAmountKobo = amount === null ? null : amount * 100;
    }

    if ("availabilityStatus" in body) {
      if (!["AVAILABLE", "UNAVAILABLE", "RENTED"].includes(String(body.availabilityStatus))) {
        return Response.json(
          { success: false, message: "Invalid availability status." },
          { status: 400, headers }
        );
      }

      updates.availabilityStatus = String(body.availabilityStatus);
    }

    if ("status" in body) {
      if (body.status !== "DRAFT" && body.status !== "PUBLISHED") {
        return Response.json(
          { success: false, message: "Status must be DRAFT or PUBLISHED." },
          { status: 400, headers }
        );
      }

      updates.status = body.status;
      updates.publishedAt =
        body.status === "PUBLISHED"
          ? existing.publishedAt || new Date()
          : null;
    }

    await db.orm.public.Accommodation.where({ id }).update(updates);

    const accommodation = await db.orm.public.Accommodation
      .where({ id })
      .first();

    const finalStatus = updates.status ?? existing.status;
    const action =
      existing.status !== finalStatus
        ? finalStatus === "PUBLISHED"
          ? "ACCOMMODATION_PUBLISHED"
          : "ACCOMMODATION_UNPUBLISHED"
        : "ACCOMMODATION_UPDATED";

    await recordActivity({
      userId: user.id,
      action,
      entityType: "ACCOMMODATION",
      entityId: id,
      description: `Updated accommodation listing: ${accommodation?.title ?? existing.title}`,
      metadata: { status: finalStatus },
    });

    return Response.json(
      { success: true, message: "Accommodation listing updated.", accommodation },
      { headers }
    );
  } catch (error) {
    console.error("Update accommodation error:", error);

    return Response.json(
      { success: false, message: "Unable to update accommodation listing." },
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
        { success: false, message: "Invalid accommodation ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Accommodation
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Accommodation listing not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.Accommodation.where({ id }).delete();

    await recordActivity({
      userId: user.id,
      action: "ACCOMMODATION_DELETED",
      entityType: "ACCOMMODATION",
      entityId: id,
      description: `Deleted accommodation listing: ${existing.title}`,
    });

    return Response.json(
      { success: true, message: "Accommodation listing deleted." },
      { headers }
    );
  } catch (error) {
    console.error("Delete accommodation error:", error);

    return Response.json(
      { success: false, message: "Unable to delete accommodation listing." },
      { status: 500, headers }
    );
  }
}