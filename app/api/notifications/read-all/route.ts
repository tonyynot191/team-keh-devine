
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "no-store, private",
};

export async function PATCH(request: Request) {
  const user =
    request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Please sign in to continue.",
      },
      { status: 401, headers }
    );
  }

  try {
    await db.orm.public.Notification
      .where({
        userId: user.id,
        isRead: false,
      })
      .updateAndCount({
        isRead: true,
        readAt: new Date(),
      });

    return Response.json(
      {
        success: true,
        message: "All notifications marked as read.",
      },
      { headers }
    );
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to update notifications.",
      },
      { status: 500, headers }
    );
  }
}
