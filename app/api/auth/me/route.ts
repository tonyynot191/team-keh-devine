import { db } from "@/src/prisma/db";
import {
  verifySession,
  renewSession,
} from "@/lib/auth/session";

const noStoreHeaders = {
  "Cache-Control": "no-store, private",
};

export async function GET(request: Request) {
  const platform =
    request.headers.get("x-team-keh-client") === "app"
      ? "APP"
      : "WEB";

  const session = await verifySession(platform);

  if (!session) {
    return Response.json(
      { success: false, message: "You are not logged in." },
      { status: 401, headers: noStoreHeaders }
    );
  }

  try {
    const user = await db.orm.public.User
      .where({ id: session.userId })
      .first();

    if (!user || !user.isActive) {
      return Response.json(
        { success: false, message: "Account not found or inactive." },
        { status: 401, headers: noStoreHeaders }
      );
    }

    const renewed = await renewSession(platform, session.userId);

    if (!renewed) {
      return Response.json(
        { success: false, message: "Your session has expired. Please log in again." },
        { status: 401, headers: noStoreHeaders }
      );
    }

    return Response.json(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role,
          profileImageUrl: user.profileImageUrl,
        },
      },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    console.error("Current user error:", error);
    return Response.json(
      { success: false, message: "Unable to retrieve account information." },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
