
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { notifyActiveUsers } from "@/lib/notifications";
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
        { success: false, message: "Invalid announcement ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid announcement details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowed = ["title", "summary", "content", "category", "status"];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowed.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Invalid update fields." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Announcement
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Announcement not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      title?: string;
      summary?: string;
      content?: string;
      category?: string;
      status?: string;
      publishedAt?: Date | null;
    } = {};

    for (const field of ["title", "summary", "content", "category"] as const) {
      if (field in data) {
        if (typeof data[field] !== "string") {
          return Response.json(
            { success: false, message: `${field} must be text.` },
            { status: 400, headers }
          );
        }

        const value = data[field].trim();
        const limits = {
          title: 200,
          summary: 500,
          content: 50000,
          category: 100,
        };

        if (!value || value.length > limits[field]) {
          return Response.json(
            {
              success: false,
              message: `${field} is required and must be within its length limit.`,
            },
            { status: 400, headers }
          );
        }

        updates[field] = value;
      }
    }

    if ("status" in data) {
      if (data.status !== "DRAFT" && data.status !== "PUBLISHED") {
        return Response.json(
          { success: false, message: "Status must be DRAFT or PUBLISHED." },
          { status: 400, headers }
        );
      }

      updates.status = data.status;
      updates.publishedAt =
        data.status === "PUBLISHED"
          ? existing.publishedAt || new Date()
          : null;
    }

    await db.orm.public.Announcement.where({ id }).update(updates);

    const announcement = await db.orm.public.Announcement
      .where({ id })
      .first();

    const finalStatus = updates.status ?? existing.status;

    const publicContentChanged =
      (updates.title !== undefined && updates.title !== existing.title) ||
      (updates.summary !== undefined && updates.summary !== existing.summary) ||
      (updates.content !== undefined && updates.content !== existing.content) ||
      (updates.category !== undefined && updates.category !== existing.category);

    const shouldNotify =
      finalStatus === "PUBLISHED" &&
      (existing.status !== "PUBLISHED" || publicContentChanged);

    if (shouldNotify) {
      try {
        await notifyActiveUsers({
          excludeUserId: user.id,
          title:
            existing.status === "PUBLISHED"
              ? "Announcement updated"
              : "New announcement",
          message: announcement?.summary ?? existing.summary,
          link: "/announcements",
        });
      } catch (notificationError) {
        console.error(
          "Announcement update notification error:",
          notificationError
        );
      }
    }

    return Response.json(
      { success: true, message: "Announcement updated.", announcement },
      { headers }
    );
  } catch (error) {
    console.error("Update announcement error:", error);

    return Response.json(
      { success: false, message: "Unable to update announcement." },
      { status: 500, headers }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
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
        { success: false, message: "Invalid announcement ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Announcement
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Announcement not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.Announcement.where({ id }).delete();

    return Response.json(
      { success: true, message: "Announcement deleted." },
      { headers }
    );
  } catch (error) {
    console.error("Delete announcement error:", error);

    return Response.json(
      { success: false, message: "Unable to delete announcement." },
      { status: 500, headers }
    );
  }
}
