import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const headers = {
  "Cache-Control": "no-store, private",
};

// The declared type can be faked, so check the file's first bytes.
function looksLikeImage(bytes: Buffer) {
  const hex = bytes.subarray(0, 12).toString("hex");
  const text = bytes.subarray(0, 12).toString("latin1");
  return (
    hex.startsWith("ffd8ff") ||
    hex.startsWith("89504e470d0a1a0a") ||
    (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") ||
    text.slice(4, 12) === "ftypavif"
  );
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers });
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

function uploadProfileImage(
  buffer: Buffer
): Promise<{ secure_url: string; public_id: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "team-keh-devine/profiles",
        resource_type: "image",
        transformation: [{ width: 1024, height: 1024, crop: "limit" }],
        allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Profile image upload failed."));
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
  const isAppRequest = request.headers.get("x-team-keh-client") === "app";
  const user = isAppRequest
    ? await getAuthenticatedAppUser()
    : await getAuthenticatedUser();

  if (!user) {
    return json({ success: false, message: "Please sign in to continue." }, 401);
  }

  let uploadedPublicId: string | null = null;

  try {
    configureCloudinary();

    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File)) {
      return json({ success: false, message: "Select a profile image." }, 400);
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return json({
        success: false,
        message: "Use a JPEG, PNG, WebP, or AVIF image.",
      }, 400);
    }

    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      return json({
        success: false,
        message: "The image must be greater than 0 and no larger than 5 MB.",
      }, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!looksLikeImage(buffer)) {
      return json({ success: false, message: "That file is not a valid image." }, 400);
    }
    const uploaded = await uploadProfileImage(buffer);
    uploadedPublicId = uploaded.public_id;

    await db.orm.public.User
      .where({ id: user.id })
      .update({
        profileImageUrl: uploaded.secure_url,
        profileImagePublicId: uploaded.public_id,
        updatedAt: new Date(),
      });

    if (user.profileImagePublicId) {
      await cloudinary.uploader.destroy(user.profileImagePublicId, {
        resource_type: "image",
      }).catch((error) => {
        console.error("Previous profile image cleanup error:", error);
      });
    }

    return json({
      success: true,
      message: "Profile picture updated.",
      profileImageUrl: uploaded.secure_url,
    });
  } catch (error) {
    if (uploadedPublicId) {
      await cloudinary.uploader.destroy(uploadedPublicId, {
        resource_type: "image",
      }).catch(() => undefined);
    }

    console.error("Profile image upload error:", error);

    return json({
      success: false,
      message: "Unable to update your profile picture.",
    }, 500);
  }
}

export async function DELETE(request: NextRequest) {
  const isAppRequest = request.headers.get("x-team-keh-client") === "app";
  const user = isAppRequest
    ? await getAuthenticatedAppUser()
    : await getAuthenticatedUser();

  if (!user) {
    return json({ success: false, message: "Please sign in to continue." }, 401);
  }

  try {
    await db.orm.public.User
      .where({ id: user.id })
      .update({
        profileImageUrl: null,
        profileImagePublicId: null,
        updatedAt: new Date(),
      });

    if (user.profileImagePublicId) {
      configureCloudinary();

      await cloudinary.uploader.destroy(user.profileImagePublicId, {
        resource_type: "image",
      }).catch((error) => {
        console.error("Profile image deletion error:", error);
      });
    }

    return json({
      success: true,
      message: "Profile picture removed.",
    });
  } catch (error) {
    console.error("Profile image removal error:", error);

    return json({
      success: false,
      message: "Unable to remove your profile picture.",
    }, 500);
  }
}
