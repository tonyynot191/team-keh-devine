
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { createNotification } from "@/lib/notifications";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please log in first." },
      { status: 401, headers }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: 403, headers }
    );
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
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
        { success: false, message: "Invalid website details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowedKeys = ["name", "description", "status"];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowedKeys.includes(key))
    ) {
      return Response.json(
        {
          success: false,
          message: "Only name, description and status can be updated.",
        },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Website
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Website project not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      name?: string;
      description?: string | null;
      status?: string;
    } = {};

    if ("name" in data) {
      if (typeof data.name !== "string") {
        return Response.json(
          { success: false, message: "Website name must be text." },
          { status: 400, headers }
        );
      }

      const name = data.name.trim();

      if (!name || name.length > 100) {
        return Response.json(
          {
            success: false,
            message: "Website name is required and must be 100 characters or fewer.",
          },
          { status: 400, headers }
        );
      }

      updates.name = name;
    }

    if ("description" in data) {
      if (
        data.description !== null &&
        typeof data.description !== "string"
      ) {
        return Response.json(
          { success: false, message: "Description must be text or null." },
          { status: 400, headers }
        );
      }

      const description =
        typeof data.description === "string"
          ? data.description.trim()
          : null;

      if (description && description.length > 1000) {
        return Response.json(
          {
            success: false,
            message: "Description must be 1,000 characters or fewer.",
          },
          { status: 400, headers }
        );
      }

      updates.description = description || null;
    }

    if ("status" in data) {
      if (
        data.status !== "DRAFT" &&
        data.status !== "ARCHIVED"
      ) {
        return Response.json(
          {
            success: false,
            message: "Only DRAFT and ARCHIVED statuses are currently supported.",
          },
          { status: 400, headers }
        );
      }

      updates.status = data.status;
    }

    await db.orm.public.Website
      .where({ id })
      .update(updates);

    const updated = await db.orm.public.Website
      .where({ id })
      .first();

    if (!updated) {
      return Response.json(
        {
          success: false,
          message: "Website project could not be found after updating.",
        },
        { status: 404, headers }
      );
    }

    // Notify the website owner only when the status actually changes.
    if (
      updates.status !== undefined &&
      updates.status !== existing.status
    ) {
      const archived = updates.status === "ARCHIVED";

      try {
        await createNotification({
          userId: existing.ownerId,
          title: archived
            ? "Your website has been archived"
            : "Your website has been moved to draft",
          message: archived
            ? `Your website project "${updated.name}" has been archived by an administrator. Contact the platform administrators if you need assistance.`
            : `Your website project "${updated.name}" has been moved to draft by an administrator.`,
          type: "ACCOUNT",
          link: "/dashboard",
        });
      } catch (notificationError) {
        console.error(
          "Website status notification error:",
          notificationError
        );
      }
    }

    return Response.json(
      {
        success: true,
        message: "Website project updated successfully.",
        website: {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
          status: updated.status,
          ownerId: updated.ownerId,
          createdAt: updated.createdAt,
          updatedAt: updated.updatedAt,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin website update error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to update website project.",
      },
      { status: 500, headers }
    );
  }
}
