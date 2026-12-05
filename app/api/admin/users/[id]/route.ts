
import { requireRole } from "@/lib/auth/permissions";
import { createNotification } from "@/lib/notifications";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await requireRole(["ADMIN"]);

    if (!access.authorized) {
      return Response.json(
        { success: false, message: "Administrator access required." },
        { status: access.status, headers }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json(
        { success: false, message: "Invalid user ID." },
        { status: 400, headers }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { success: false, message: "Invalid request body." },
        { status: 400, headers }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid user update." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowedKeys = ["isActive", "role"];

    if (
      Object.keys(data).length !== 1 ||
      !Object.keys(data).every((key) => allowedKeys.includes(key))
    ) {
      return Response.json(
        {
          success: false,
          message: "Only one supported account change is allowed per request.",
        },
        { status: 400, headers }
      );
    }

    const target = await db.orm.public.User
      .where({ id })
      .first();

    if (!target) {
      return Response.json(
        { success: false, message: "User not found." },
        { status: 404, headers }
      );
    }

    if (target.role === "ADMIN") {
      return Response.json(
        {
          success: false,
          message: "Administrator accounts cannot be changed through User Management.",
        },
        { status: 403, headers }
      );
    }

    const updates: { isActive?: boolean; role?: string } = {};

    if (Object.prototype.hasOwnProperty.call(data, "isActive")) {
      if (typeof data.isActive !== "boolean") {
        return Response.json(
          { success: false, message: "Invalid account status." },
          { status: 400, headers }
        );
      }

      if (id === access.user.id && data.isActive === false) {
        return Response.json(
          {
            success: false,
            message: "You cannot deactivate your own account.",
          },
          { status: 403, headers }
        );
      }

      updates.isActive = data.isActive;
    }

    if (Object.prototype.hasOwnProperty.call(data, "role")) {
      if (
        data.role !== "STUDENT" &&
        data.role !== "WEBSITE_OWNER"
      ) {
        return Response.json(
          {
            success: false,
            message: "Only STUDENT and WEBSITE_OWNER roles can be assigned here.",
          },
          { status: 400, headers }
        );
      }

      updates.role = data.role;
    }

    const updated = await db.orm.public.User
      .where({ id })
      .update(updates);

    if (!updated) {
      return Response.json(
        { success: false, message: "Account could not be updated." },
        { status: 500, headers }
      );
    }

    // Notify the affected user only when an actual account change occurred.
    let notificationTitle = "";
    let notificationMessage = "";

    if (
      updates.isActive !== undefined &&
      updates.isActive !== target.isActive
    ) {
      notificationTitle = updates.isActive
        ? "Your account has been activated"
        : "Your account has been deactivated";

      notificationMessage = updates.isActive
        ? "Your account is now active. You can access your account again."
        : "Your account has been deactivated by an administrator. Contact the platform administrators if you believe this was a mistake.";
    } else if (
      updates.role !== undefined &&
      updates.role !== target.role
    ) {
      notificationTitle = "Your account role has changed";

      notificationMessage =
        updates.role === "WEBSITE_OWNER"
          ? "Your account role has been changed to Website Owner."
          : "Your account role has been changed to Student.";
    }

    if (notificationTitle) {
      try {
        await createNotification({
          userId: id,
          title: notificationTitle,
          message: notificationMessage,
          type: "ACCOUNT",
          link: "/dashboard",
        });
      } catch (notificationError) {
        console.error(
          "Account update notification error:",
          notificationError
        );
      }
    }

    return Response.json(
      {
        success: true,
        message: "Account updated successfully.",
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          username: updated.username,
          role: updated.role,
          isActive: updated.isActive,
          createdAt: updated.createdAt,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin user update error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to update this account.",
      },
      { status: 500, headers }
    );
  }
}
