import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";


function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const announcementId = Number(
      request.nextUrl.searchParams.get("announcementId")
    );
    const eventId = Number(request.nextUrl.searchParams.get("eventId"));

    const allMedia = await db.orm.public.MediaAsset.all();

    const media = allMedia
      .filter((item) => {
        if (Number.isInteger(announcementId) && announcementId > 0) {
          return item.announcementId === announcementId;
        }

        if (Number.isInteger(eventId) && eventId > 0) {
          return item.eventId === eventId;
        }

        return true;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return json({ media });
  } catch (error) {
    console.error("Admin media GET error:", error);
    return json({ error: "Unable to load media." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const body = await request.json();

    const type = String(body.type ?? "").toUpperCase();
    const url = String(body.url ?? "").trim();
    const altText = body.altText ? String(body.altText).trim() : null;
    const caption = body.caption ? String(body.caption).trim() : null;

    const announcementId =
      body.announcementId == null ? null : Number(body.announcementId);

    const eventId =
      body.eventId == null ? null : Number(body.eventId);

    const sortOrder = Number(body.sortOrder ?? 0);
    const isFeatured = body.isFeatured === true;

    if (!["IMAGE", "VIDEO"].includes(type)) {
      return json({ error: "Media type must be IMAGE or VIDEO." }, 400);
    }

    if (!url || url.length > 2048 || !validUrl(url)) {
      return json({ error: "A valid HTTPS media URL is required." }, 400);
    }

    if (
      (announcementId === null && eventId === null) ||
      (announcementId !== null && eventId !== null)
    ) {
      return json(
        { error: "Attach media to exactly one announcement or event." },
        400
      );
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return json({ error: "Invalid media sort order." }, 400);
    }

    if (
      announcementId !== null &&
      (!Number.isSafeInteger(announcementId) || announcementId <= 0)
    ) {
      return json({ error: "Invalid announcement ID." }, 400);
    }

    if (
      eventId !== null &&
      (!Number.isSafeInteger(eventId) || eventId <= 0)
    ) {
      return json({ error: "Invalid event ID." }, 400);
    }

    if (announcementId !== null) {
      const announcement = await db.orm.public.Announcement
        .where({ id: announcementId })
        .first();

      if (!announcement) {
        return json({ error: "Announcement not found." }, 404);
      }
    }

    if (eventId !== null) {
      const event = await db.orm.public.Event
        .where({ id: eventId })
        .first();

      if (!event) {
        return json({ error: "Event not found." }, 404);
      }
    }

    const media = await db.orm.public.MediaAsset.create({
      _type: type,
      url,
      provider: "EXTERNAL",
      altText,
      caption,
      sortOrder,
      isFeatured,
      announcementId,
      eventId,
    });

    return json({ media }, 201);
  } catch (error) {
    console.error("Admin media POST error:", error);
    return json({ error: "Unable to save media." }, 500);
  }
}