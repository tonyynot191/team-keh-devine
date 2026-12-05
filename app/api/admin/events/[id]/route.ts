
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";
import {
  createNotification,
  notifyActiveUsers,
} from "@/lib/notifications";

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
            {
              success: false,
              message: `${field} must be text.`,
            },
            { status: 400, headers }
          );
        }

        const value = data[field].trim();

        if (!value || value.length > limits[field]) {
          return Response.json(
            {
              success: false,
              message: `${field} is required and exceeds no length limit.`,
            },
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
      updates.endDate !== undefined
        ? updates.endDate
        : existing.endDate;

    if (nextEnd && nextEnd < nextStart) {
      return Response.json(
        {
          success: false,
          message: "End date cannot be before start date.",
        },
        { status: 400, headers }
      );
    }

    if ("status" in data) {
      if (data.status !== "DRAFT" && data.status !== "PUBLISHED") {
        return Response.json(
          {
            success: false,
            message: "Status must be DRAFT or PUBLISHED.",
          },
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
            {
              success: false,
              message: "Public event publishing is currently disabled.",
            },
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

    // Detect meaningful changes to publicly visible event information.
    const publicDetailsChanged =
      (updates.title !== undefined &&
        updates.title !== existing.title) ||
      (updates.description !== undefined &&
        updates.description !== existing.description) ||
      (updates.category !== undefined &&
        updates.category !== existing.category) ||
      (updates.venue !== undefined &&
        updates.venue !== existing.venue) ||
      (updates.startDate !== undefined &&
        updates.startDate.getTime() !==
          new Date(existing.startDate).getTime()) ||
      (updates.endDate !== undefined &&
        (updates.endDate?.getTime() ?? null) !==
          (existing.endDate
            ? new Date(existing.endDate).getTime()
            : null));

    await db.orm.public.Event.where({ id }).update(updates);

    const event = await db.orm.public.Event.where({ id }).first();

    if (!event) {
      return Response.json(
        {
          success: false,
          message: "Event not found after updating.",
        },
        { status: 404, headers }
      );
    }

    const wasPublished =
      existing.status !== "PUBLISHED" &&
      event.status === "PUBLISHED";

    // Preserve the administrator's confirmation notification.
    try {
      await createNotification({
        userId: user.id,
        title: wasPublished ? "Event Published" : "Event Updated",
        message: wasPublished
          ? `Your event "${event.title}" has been published successfully.`
          : `Your event "${event.title}" has been updated successfully.`,
        type: "ADMIN",
        link: `/events/${event.id}`,
      });
    } catch (notificationError) {
      console.error(
        "Unable to create event update notification:",
        notificationError
      );
    }

    // Notify other active users when an event is published or its
    // public information changes while it is already published.
    const shouldNotifyUsers =
      event.status === "PUBLISHED" &&
      (wasPublished || publicDetailsChanged);

    if (shouldNotifyUsers) {
      try {
        await notifyActiveUsers({
          excludeUserId: user.id,
          title: wasPublished ? "New Event Published" : "Event Updated",
          message: wasPublished
            ? `${event.title} has been published. Check the event details.`
            : `The event "${event.title}" has been updated.`,
          type: "EVENT",
          link: `/events/${event.id}`,
        });
      } catch (notificationError) {
        console.error(
          "Unable to notify users about event changes:",
          notificationError
        );
      }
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

    try {
      await createNotification({
        userId: user.id,
        title: "Event Deleted",
        message: `The event "${existing.title}" has been successfully deleted.`,
        type: "ADMIN",
      });
    } catch (notificationError) {
      console.error(
        "Unable to create event deletion notification:",
        notificationError
      );
    }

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
