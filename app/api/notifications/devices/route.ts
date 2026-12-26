
import { cookies } from "next/headers";
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "no-store, private",
};

const allowedPlatforms = ["WEB", "ANDROID", "IOS"] as const;

type DevicePlatform = (typeof allowedPlatforms)[number];

function safeDevice(device: {
  id: number;
  platform: string;
  deviceName: string | null;
  isActive: boolean;
  lastSeenAt: Date;
  createdAt: Date;
}) {
  return {
    id: device.id,
    platform: device.platform,
    deviceName: device.deviceName,
    isActive: device.isActive,
    lastSeenAt: device.lastSeenAt,
    createdAt: device.createdAt,
  };
}

export async function GET(request: Request) {
  const user =
    request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please sign in to continue." },
      { status: 401, headers }
    );
  }

  try {
    const devices = await db.orm.public.NotificationDevice
      .where({ userId: user.id })
      .all();

    devices.sort(
      (a, b) =>
        new Date(b.lastSeenAt).getTime() -
        new Date(a.lastSeenAt).getTime()
    );

    return Response.json(
      {
        success: true,
        devices: devices.map(safeDevice),
      },
      { headers }
    );
  } catch (error) {
    console.error("Device retrieval error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to retrieve registered devices.",
      },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
  const user =
    request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please sign in to continue." },
      { status: 401, headers }
    );
  }

  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid registration details." },
        { status: 400, headers }
      );
    }

    const platform = body.platform;

    const token =
      typeof body.token === "string" ? body.token.trim() : "";

    const fid =
      typeof body.fid === "string" ? body.fid.trim() : "";

    const deviceName =
      typeof body.deviceName === "string"
        ? body.deviceName.trim()
        : null;

    if (
      typeof platform !== "string" ||
      !allowedPlatforms.includes(platform as DevicePlatform)
    ) {
      return Response.json(
        { success: false, message: "Invalid device platform." },
        { status: 400, headers }
      );
    }

    // An FCM registration token is required for push delivery.
    if (!token) {
      return Response.json(
        { success: false, message: "An FCM registration token is required." },
        { status: 400, headers }
      );
    }

    if (
      token.length < 20 ||
      token.length > 4096 ||
      /[\u0000-\u001F\u007F]/.test(token)
    ) {
      return Response.json(
        { success: false, message: "Invalid FCM registration token." },
        { status: 400, headers }
      );
    }

    if (
      fid &&
      (
        fid.length < 10 ||
        fid.length > 256 ||
        !/^[A-Za-z0-9_-]+$/.test(fid)
      )
    ) {
      return Response.json(
        { success: false, message: "Invalid Firebase installation ID." },
        { status: 400, headers }
      );
    }

    if (
      deviceName !== null &&
      (
        deviceName.length > 100 ||
        /[\u0000-\u001F\u007F]/.test(deviceName)
      )
    ) {
      return Response.json(
        { success: false, message: "Invalid device name." },
        { status: 400, headers }
      );
    }

    // Look up both identifiers independently.
    const tokenDevice = await db.orm.public.NotificationDevice
      .where({ token })
      .first();

    const fidDevice = fid
      ? await db.orm.public.NotificationDevice
          .where({ fid })
          .first()
      : null;

    // Prevent identifiers from being claimed by another account.
    if (
      (tokenDevice?.isActive && tokenDevice.userId !== user.id) ||
      (fidDevice?.isActive && fidDevice.userId !== user.id)
    ) {
      return Response.json(
        {
          success: false,
          message:
            "This device is already registered to another account. Unregister it from that account before registering it here.",
        },
        { status: 409, headers }
      );
    }

    // The token and the installation ID point at two different records.
    if (tokenDevice && fidDevice && tokenDevice.id !== fidDevice.id) {
      if (tokenDevice.userId !== user.id || fidDevice.userId !== user.id) {
        return Response.json(
          {
            success: false,
            message:
              "This device is registered under another account. Sign in to that account and turn off push there first.",
          },
          { status: 409, headers }
        );
      }

      // Same account, same browser: an older version saved the token and the
      // installation ID separately. Keep the token record, retire the duplicate.
      await db.orm.public.NotificationDevice
        .where({ id: fidDevice.id })
        .update({ fid: null, isActive: false });
    }

    const existing = tokenDevice ?? fidDevice;
    const now = new Date();

    if (existing) {
      await db.orm.public.NotificationDevice
        .where({
          id: existing.id,
        })
        .update({
          userId: user.id,
          platform,
          token,
          ...(fid ? { fid } : {}),
          deviceName,
          isActive: true,
          lastSeenAt: now,
        });
    } else {
      await db.orm.public.NotificationDevice.create({
        userId: user.id,
        platform,
        token,
        fid: fid || null,
        deviceName,
        isActive: true,
        lastSeenAt: now,
      });
    }

    const finalDevice = await db.orm.public.NotificationDevice
      .where({ token, userId: user.id })
      .first();

    if (!finalDevice) {
      throw new Error("Registered device could not be retrieved.");
    }

    // Lets logout switch off push for this browser.
    (await cookies()).set("team-keh-push-device", String(finalDevice.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 10,
    });

    return Response.json(
      {
        success: true,
        message: "Device registered successfully.",
        device: safeDevice(finalDevice),
      },
      { headers }
    );
  } catch (error) {
    console.error("Device registration error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to register this device.",
      },
      { status: 500, headers }
    );
  }
}

export async function DELETE(request: Request) {
  const user =
    request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please sign in to continue." },
      { status: 401, headers }
    );
  }

  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid request details." },
        { status: 400, headers }
      );
    }

    const deviceId = Number(body.deviceId);

    if (!Number.isSafeInteger(deviceId) || deviceId < 1) {
      return Response.json(
        { success: false, message: "Invalid device ID." },
        { status: 400, headers }
      );
    }

    const device = await db.orm.public.NotificationDevice
      .where({
        id: deviceId,
        userId: user.id,
      })
      .first();

    if (!device) {
      return Response.json(
        { success: false, message: "Device not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.NotificationDevice
      .where({
        id: deviceId,
        userId: user.id,
      })
      .update({
        isActive: false,
      });

    return Response.json(
      {
        success: true,
        message: "Device unregistered successfully.",
      },
      { headers }
    );
  } catch (error) {
    console.error("Device unregistration error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to unregister this device.",
      },
      { status: 500, headers }
    );
  }
}
