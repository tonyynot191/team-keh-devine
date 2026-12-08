import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";

const MAX_FILES = 10;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not configured.");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

function uploadToCloudinary(
  buffer: Buffer,
  resourceType: "image" | "video"
): Promise<{ secure_url: string; public_id: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "team-keh-devine/content",
        resource_type: resourceType,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed."));
          return;
        }

        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    configureCloudinary();

    const formData = await request.formData();

    const files = formData.getAll("files").filter(
      (value): value is File => value instanceof File
    );

    if (files.length === 0) {
      return json({ error: "Select at least one file." }, 400);
    }

    if (files.length > MAX_FILES) {
      return json({ error: `You can upload up to ${MAX_FILES} files at once.` }, 400);
    }

    const announcementValue = formData.get("announcementId");
    const eventValue = formData.get("eventId");

    const announcementId =
      announcementValue === null ? null : Number(announcementValue);
    const eventId = eventValue === null ? null : Number(eventValue);

    if (
      (announcementId === null && eventId === null) ||
      (announcementId !== null && eventId !== null)
    ) {
      return json(
        { error: "Attach uploads to exactly one announcement or event." },
        400
      );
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

      if (!announcement) return json({ error: "Announcement not found." }, 404);
    }

    if (eventId !== null) {
      const event = await db.orm.public.Event
        .where({ id: eventId })
        .first();

      if (!event) return json({ error: "Event not found." }, 404);
    }

    for (const file of files) {
      const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
      const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);

      if (!isImage && !isVideo) {
        return json({ error: `${file.name} is not a supported image or video.` }, 400);
      }

      if (isImage && file.size > MAX_IMAGE_SIZE) {
        return json({ error: `${file.name} exceeds the 10 MB image limit.` }, 400);
      }

      if (isVideo && file.size > MAX_VIDEO_SIZE) {
        return json({ error: `${file.name} exceeds the 50 MB video limit.` }, 400);
      }

      if (file.size === 0) {
        return json({ error: `${file.name} is empty.` }, 400);
      }
    }

    const sortOrder = Number(formData.get("sortOrder") ?? 0);

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return json({ error: "Invalid display order." }, 400);
    }

    const altText = String(formData.get("altText") ?? "").trim().slice(0, 300);
    const caption = String(formData.get("caption") ?? "").trim().slice(0, 500);
    const isFeatured = formData.get("isFeatured") === "true";

    const uploadedMedia = [];

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
      const resourceType = isImage ? "image" : "video";
      const buffer = Buffer.from(await file.arrayBuffer());

      const uploaded = await uploadToCloudinary(buffer, resourceType);

      try {
        const media = await db.orm.public.MediaAsset.create({
          _type: isImage ? "IMAGE" : "VIDEO",
          url: uploaded.secure_url,
          provider: "CLOUDINARY",
          publicId: uploaded.public_id,
          altText: altText || null,
          caption: caption || null,
          sortOrder: sortOrder + index,
          isFeatured: isFeatured && index === 0,
          announcementId,
          eventId,
        });

        uploadedMedia.push(media);
      } catch (error) {
        await cloudinary.uploader.destroy(uploaded.public_id, {
          resource_type: resourceType,
        }).catch(() => undefined);

        throw error;
      }
    }

    return json({ media: uploadedMedia }, 201);
  } catch (error) {
    console.error("Admin media upload error:", error);

    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to upload media.",
      },
      500
    );
  }
}