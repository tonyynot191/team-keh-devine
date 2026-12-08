import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { recordActivity } from "@/lib/activity-logs";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function getText(value: unknown, max: number, required = false) {
  if (value === null && !required) return null;
  if (typeof value !== "string") return undefined;

  const result = value.trim();

  if ((!result && required) || result.length > max) {
    return undefined;
  }

  return result || null;
}

function getPhotos(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (!Array.isArray(value) || value.length > 20) return undefined;

  const photos: string[] = [];

  for (const item of value) {
    if (
      typeof item !== "string" ||
      item.length > 2000 ||
      !(/^(https:\/\/|http:\/\/|\/uploads\/)/i).test(item)
    ) {
      return undefined;
    }

    photos.push(item);
  }

  return JSON.stringify(photos);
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
    const accommodations = await db.orm.public.Accommodation.all();

    accommodations.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return Response.json(
      { success: true, accommodations },
      { headers }
    );
  } catch (error) {
    console.error("Admin accommodation retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve accommodation listings." },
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
        { success: false, message: "Invalid accommodation details." },
        { status: 400, headers }
      );
    }

    const title = getText(body.title, 200, true);
    const type = getText(body.type, 100, true);
    const location = getText(body.location, 200, true);
    const address = getText(body.address, 500);
    const description = getText(body.description, 10000, true);
    const facilities = getText(body.facilities, 5000);
    const contactName = getText(body.contactName, 150);
    const contactPhone = getText(body.contactPhone, 50);
    const contactEmail = getText(body.contactEmail, 254);
    const paymentPeriod = getText(body.paymentPeriod, 50);

    const slugInput = getText(body.slug, 150);
    const slug = slugInput || (title ? slugify(title) : "");

    const rentAmountNaira = body.rentAmountNaira;

    if (
      !title || !type || !location || !description ||
      address === undefined ||
      facilities === undefined ||
      contactName === undefined ||
      contactPhone === undefined ||
      contactEmail === undefined ||
      paymentPeriod === undefined ||
      !slug ||
      (rentAmountNaira !== undefined &&
        rentAmountNaira !== null &&
        (typeof rentAmountNaira !== "number" ||
          !Number.isSafeInteger(rentAmountNaira) ||
          rentAmountNaira < 0 ||
          rentAmountNaira > 1000000000))
    ) {
      return Response.json(
        { success: false, message: "Check the required fields and rent amount." },
        { status: 400, headers }
      );
    }

    const photos = getPhotos(body.photoUrls ?? []);

    if (photos === undefined) {
      return Response.json(
        { success: false, message: "Photo URLs must be valid URLs or /uploads/ paths (maximum 20)." },
        { status: 400, headers }
      );
    }

    const status =
      body.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

    const availabilityStatus =
      body.availabilityStatus === "UNAVAILABLE" ||
      body.availabilityStatus === "RENTED"
        ? body.availabilityStatus
        : "AVAILABLE";

    const existing = await db.orm.public.Accommodation
      .where({ slug })
      .first();

    if (existing) {
      return Response.json(
        { success: false, message: "A listing with this URL slug already exists." },
        { status: 409, headers }
      );
    }

    const accommodation = await db.orm.public.Accommodation.create({
      title,
      slug,
      _type: type,
      location,
      address,
      description,
      facilities,
      photoUrls: photos,
      rentAmountKobo:
        rentAmountNaira == null ? null : rentAmountNaira * 100,
      currency: "NGN",
      paymentPeriod,
      availabilityStatus,
      status,
      contactName,
      contactPhone,
      contactEmail,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      createdById: user.id,
    });

    await recordActivity({
      userId: user.id,
      action: status === "PUBLISHED" ? "ACCOMMODATION_PUBLISHED" : "ACCOMMODATION_CREATED",
      entityType: "ACCOMMODATION",
      entityId: accommodation.id,
      description: `Created accommodation listing: ${title}`,
      metadata: { status, availabilityStatus },
    });

    return Response.json(
      {
        success: true,
        message: "Accommodation listing created successfully.",
        accommodation,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create accommodation error:", error);

    return Response.json(
      { success: false, message: "Unable to create accommodation listing." },
      { status: 500, headers }
    );
  }
}