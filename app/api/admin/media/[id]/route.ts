import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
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
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return json({ error: "Invalid media ID." }, 400);
    }

    const existing = await db.orm.public.MediaAsset.where({ id }).first();
    if (!existing) return json({ error: "Media not found." }, 404);

    const body = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.type !== undefined) {
      const type = String(body.type).toUpperCase();
      if (!["IMAGE", "VIDEO"].includes(type)) {
        return json({ error: "Invalid media type." }, 400);
      }
      updates.type = type;
    }

    if (body.url !== undefined) {
      const url = String(body.url).trim();
      if (!url || url.length > 2048 || !validUrl(url)) {
        return json({ error: "A valid HTTPS URL is required." }, 400);
      }
      updates.url = url;
    }

    if (body.altText !== undefined) {
      updates.altText = body.altText ? String(body.altText).trim() : null;
    }

    if (body.caption !== undefined) {
      updates.caption = body.caption ? String(body.caption).trim() : null;
    }

    if (body.sortOrder !== undefined) {
      const sortOrder = Number(body.sortOrder);
      if (!Number.isInteger(sortOrder) || sortOrder < 0) {
        return json({ error: "Invalid sort order." }, 400);
      }
      updates.sortOrder = sortOrder;
    }

    if (body.isFeatured !== undefined) {
      updates.isFeatured = body.isFeatured === true;
    }

    const media = await db.orm.public.MediaAsset
      .where({ id })
      .update(updates);

    return json({ media });
  } catch (error) {
    console.error("Admin media PATCH error:", error);
    return json({ error: "Unable to update media." }, 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return json({ error: "Invalid media ID." }, 400);
    }

    const existing = await db.orm.public.MediaAsset.where({ id }).first();

    if (!existing) {
      return json({ error: "Media not found." }, 404);
    }

    // Delete the original file from Cloudinary first.
    if (existing.provider === "CLOUDINARY") {
      if (!existing.publicId) {
        return json(
          { error: "Cloudinary public ID is missing. Media was not deleted." },
          500
        );
      }

      configureCloudinary();

      const resourceType = existing._type === "VIDEO" ? "video" : "image";

      const result = await cloudinary.uploader.destroy(
        existing.publicId,
        {
          resource_type: resourceType,
          invalidate: true,
        }
      );

      if (result.result !== "ok" && result.result !== "not found") {
        console.error("Cloudinary deletion failed:", result);

        return json(
          { error: "Cloudinary could not delete the file. Database record was preserved." },
          502
        );
      }
    }

    // Remove the database record after Cloudinary deletion succeeds.
    await db.orm.public.MediaAsset.where({ id }).delete();

    return json({ success: true });
  } catch (error) {
    console.error("Admin media DELETE error:", error);

    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to delete media.",
      },
      500
    );
  }
}