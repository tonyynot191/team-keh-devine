
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "no-store, private",
};

export async function PATCH() {
  const user = await getAuthenticatedUser();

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
      .update({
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
