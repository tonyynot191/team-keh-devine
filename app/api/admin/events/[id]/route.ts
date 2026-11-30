import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";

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
        { success: false, message: "Invalid event ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid event details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowed = [
      "title",
      "description",
      "category",
      "venue",
      "startDate",
      "endDate",
      "status",
    ];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowed.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Invalid update fields." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Event.where({ id }).first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Event not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      title?: string;
      description?: string;
      category?: string;
      venue?: string;
      startDate?: Date;
      endDate?: Date | null;
      status?: string;
      publishedAt?: Date | null;
    } = {};

    const limits = {
      title: 200,
      description: 50000,
      category: 100,
      venue: 300,
    };

    for (const field of [
      "title",
      "description",
      "category",
      "venue",
    ] as const) {
      if (field in data) {
        if (typeof data[field] !== "string") {
          return Response.json(
            { success: false, message: `${field} must be text.` },
            { status: 400, headers }
          );
        }

        const value = data[field].trim();

        if (!value || value.length > limits[field]) {
          return Response.json(
            { success: false, message: `${field} is required and exceeds no length limit.` },
            { status: 400, headers }
          );
        }

        updates[field] = value;
      }
    }

    if ("startDate" in data) {
      if (typeof data.startDate !== "string") {
        return Response.json(
          { success: false, message: "Start date must be valid text." },
          { status: 400, headers }
        );
      }

      const date = new Date(data.startDate);

      if (Number.isNaN(date.getTime())) {
        return Response.json(
          { success: false, message: "Invalid start date." },
          { status: 400, headers }
        );
      }

      updates.startDate = date;
    }

    if ("endDate" in data) {
      if (data.endDate === null || data.endDate === "") {
        updates.endDate = null;
      } else if (typeof data.endDate === "string") {
        const date = new Date(data.endDate);

        if (Number.isNaN(date.getTime())) {
          return Response.json(
            { success: false, message: "Invalid end date." },
            { status: 400, headers }
          );
        }

        updates.endDate = date;
      } else {
        return Response.json(
          { success: false, message: "Invalid end date." },
          { status: 400, headers }
        );
      }
    }

    const nextStart = updates.startDate || existing.startDate;
    const nextEnd =
      updates.endDate !== undefined ? updates.endDate : existing.endDate;

    if (nextEnd && nextEnd < nextStart) {
      return Response.json(
        { success: false, message: "End date cannot be before start date." },
        { status: 400, headers }
      );
    }

    if ("status" in data) {
      if (data.status !== "DRAFT" && data.status !== "PUBLISHED") {
        return Response.json(
          { success: false, message: "Status must be DRAFT or PUBLISHED." },
          { status: 400, headers }
        );
      }
      
      if (
  data.status === "PUBLISHED" &&
  existing.status !== "PUBLISHED"
) {
  const settings = await getEventsTicketingSettings();

  if (!settings.publicEventPublishingEnabled) {
    return Response.json(
      { success: false, message: "Public event publishing is currently disabled." },
      { status: 403, headers }
    );
  }
}

      updates.status = data.status;
      updates.publishedAt =
        data.status === "PUBLISHED"
          ? existing.publishedAt || new Date()
          : null;
    }

    await db.orm.public.Event.where({ id }).update(updates);

    const event = await db.orm.public.Event.where({ id }).first();

    if (!event) {
      return Response.json(
        { success: false, message: "Event not found after updating." },
        { status: 404, headers }
      );
    }

    return Response.json(
      { success: true, message: "Event updated successfully.", event },
      { headers }
    );
  } catch (error) {
    console.error("Update event error:", error);

    return Response.json(
      { success: false, message: "Unable to update event." },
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
        { success: false, message: "Invalid event ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Event.where({ id }).first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Event not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.Event.where({ id }).delete();

    return Response.json(
      { success: true, message: "Event deleted successfully." },
      { headers }
    );
  } catch (error) {
    console.error("Delete event error:", error);

    return Response.json(
      { success: false, message: "Unable to delete event." },
      { status: 500, headers }
    );
  }
}