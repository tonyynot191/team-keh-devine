import { cookies } from "next/headers";
import { deleteSession, verifySession } from "@/lib/auth/session";
import { db } from "@/src/prisma/db";

async function stopPush(platform: "APP" | "WEB") {
  try {
    const store = await cookies();
    const id = Number(store.get("team-keh-push-device")?.value);
    const session = await verifySession(platform);
    if (!session || !Number.isSafeInteger(id) || id < 1) return;

    await db.orm.public.NotificationDevice
      .where({ id, userId: session.userId })
      .update({ isActive: false });
    store.delete("team-keh-push-device");
  } catch (error) {
    // Never block logout.
    console.error("Push cleanup on logout failed:", error);
  }
}

export async function POST(request: Request) {
  try {
    const requestUrl = new URL(request.url);
    const requestedDestination = requestUrl.searchParams.get("next");
    const isAppLogout = requestedDestination === "/app/login";

    await stopPush(isAppLogout ? "APP" : "WEB");
    await deleteSession(isAppLogout ? "APP" : "WEB");

    const destination = isAppLogout ? "/app/login" : "/login";

    return new Response(null, {
      status: 303,
      headers: {
        Location: new URL(destination, request.url).toString(),
        "Cache-Control": "no-store, private",
      },
    });
  } catch (error) {
    console.error("Logout error:", error);

    return Response.json(
      {
        success: false,
        message: "Logout could not be completed.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  }
}
