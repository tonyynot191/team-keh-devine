
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "no-store, private",
};

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext
) {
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
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        {
          success: false,
          message: "Invalid notification ID.",
        },
        { status: 400, headers }
      );
    }

    const notification = await db.orm.public.Notification
      .where({
        id,
        userId: user.id,
      })
      .first();

    if (!notification) {
      return Response.json(
        {
          success: false,
          message: "Notification not found.",
        },
        { status: 404, headers }
      );
    }

    if (!notification.isRead) {
      await db.orm.public.Notification
        .where({
          id,
          userId: user.id,
        })
        .update({
          isRead: true,
          readAt: new Date(),
        });
    }

    return Response.json(
      {
        success: true,
        message: "Notification marked as read.",
      },
      { headers }
    );
  } catch (error) {
    console.error("Mark notification as read error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to update notification.",
      },
      { status: 500, headers }
    );
  }
}
