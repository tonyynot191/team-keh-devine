import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { recordActivity } from "@/lib/activity-logs";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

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
  const text = getText(value, 2000, required);

  if (text === undefined || text === null) return text;

  if (!/^(https:\/\/|http:\/\/|\/uploads\/)/i.test(text)) {
    return undefined;
  }

  return text;
}

function getDate(value: unknown): Date | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return undefined;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function GET() {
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
    const ads = await db.orm.public.BusinessAd.all();

    ads.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return Response.json({ success: true, ads }, { headers });
  } catch (error) {
    console.error("Admin business ads retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve business advertisements." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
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
    const body: unknown = await request.json();

    if (!isObject(body)) {
      return Response.json(
        { success: false, message: "Invalid advertisement details." },
        { status: 400, headers }
      );
    }

    const businessName = getText(body.businessName, 200, true);
    const title = getText(body.title, 200, true);
    const category = getText(body.category, 100, true);
    const description = getText(body.description, 5000, true);
    const imageUrl = getUrl(body.imageUrl, true);
    const targetUrl = getUrl(body.targetUrl);
    const contactPhone = getText(body.contactPhone, 50);
    const contactEmail = getText(body.contactEmail, 254);

    const startsAt = getDate(body.startsAt);
    const endsAt = getDate(body.endsAt);

    const sortOrder =
      body.sortOrder === undefined ? 0 : body.sortOrder;

    const status: string =
      body.status === undefined ? "DRAFT" : typeof body.status === "string" ? body.status : "";

    if (
      !businessName ||
      !title ||
      !category ||
      !description ||
      !imageUrl ||
      targetUrl === undefined ||
      contactPhone === undefined ||
      contactEmail === undefined ||
      startsAt === undefined ||
      endsAt === undefined ||
      (startsAt && endsAt && endsAt <= startsAt) ||
      !Number.isSafeInteger(sortOrder) ||
      typeof sortOrder !== "number" ||
      sortOrder < 0 ||
      !STATUSES.includes(status as typeof STATUSES[number])
    ) {
      return Response.json(
        { success: false, message: "Check the advertisement fields, dates, status and display order." },
        { status: 400, headers }
      );
    }

    const now = new Date();

    const ad = await db.orm.public.BusinessAd.create({
      businessName,
      title,
      category,
      description,
      imageUrl,
      targetUrl: targetUrl ?? undefined,
      contactPhone: contactPhone ?? undefined,
      contactEmail: contactEmail ?? undefined,
      status,
      sortOrder,
      startsAt: startsAt ?? undefined,
      endsAt: endsAt ?? undefined,
      approvedAt:
        status === "APPROVED" || status === "PUBLISHED" ? now : undefined,
      publishedAt: status === "PUBLISHED" ? now : undefined,
      createdById: user.id,
    });

    await recordActivity({
      userId: user.id,
      action: "BUSINESS_AD_CREATED",
      entityType: "BUSINESS_AD",
      entityId: ad.id,
      description: `Created business advertisement: ${title}`,
      metadata: { businessName, status },
    });

    return Response.json(
      {
        success: true,
        message: "Business advertisement created successfully.",
        ad,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create business ad error:", error);

    return Response.json(
      { success: false, message: "Unable to create business advertisement." },
      { status: 500, headers }
    );
  }
}