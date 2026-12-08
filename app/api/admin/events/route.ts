
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";
import {
  createNotification,
  notifyActiveUsers,
} from "@/lib/notifications";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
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
    const events = await db.orm.public.Event.all();

    events.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return Response.json({ success: true, events }, { headers });
  } catch (error) {
    console.error("Admin events list error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve events." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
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
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid event details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;

    const title = typeof data.title === "string" ? data.title.trim() : "";
    const description =
      typeof data.description === "string" ? data.description.trim() : "";
    const category =
      typeof data.category === "string" ? data.category.trim() : "";
    const venue = typeof data.venue === "string" ? data.venue.trim() : "";
    const startDate =
      typeof data.startDate === "string" ? new Date(data.startDate) : null;
    const endDate =
      typeof data.endDate === "string" && data.endDate
        ? new Date(data.endDate)
        : null;
    const status = data.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

    const settings = await getEventsTicketingSettings();

    if (!settings.eventCreationEnabled) {
      return Response.json(
        {
          success: false,
          message: "Event creation is currently disabled by the administrator.",
        },
        { status: 403, headers }
      );
    }

    if (status === "PUBLISHED" && !settings.publicEventPublishingEnabled) {
      return Response.json(
        { success: false, message: "Public event publishing is currently disabled." },
        { status: 403, headers }
      );
    }

    if (
      !title || title.length > 200 ||
      !description || description.length > 50000 ||
      !category || category.length > 100 ||
      !venue || venue.length > 300 ||
      !startDate || Number.isNaN(startDate.getTime()) ||
      (endDate && Number.isNaN(endDate.getTime())) ||
      (endDate && endDate < startDate)
    ) {
      return Response.json(
        { success: false, message: "Check all event fields, dates and length limits." },
        { status: 400, headers }
      );
    }

    const event = await db.orm.public.Event.create({
      title,
      description,
      category,
      venue,
      startDate,
      endDate,
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      updatedAt: new Date(),
    });

    // Notify the administrator who created the event.
    try {
      await createNotification({
        userId: user.id,
        title: status === "PUBLISHED" ? "Event Published" : "Event Created",
        message:
          status === "PUBLISHED"
            ? `Your event "${title}" has been published successfully.`
            : `Your event "${title}" has been created and saved as a draft.`,
        type: "ADMIN",
        link: `/events/${event.id}`,
      });
    } catch (notificationError) {
      console.error(
        "Unable to create event notification:",
        notificationError
      );
    }

    // Notify other active users only when the event is published.
    if (status === "PUBLISHED") {
      try {
        await notifyActiveUsers({
          excludeUserId: user.id,
          title: "New Event Published",
          message: `${title} has been published. Check the event details.`,
          type: "EVENT",
          link: `/events/${event.id}`,
        });
      } catch (notificationError) {
        console.error(
          "Unable to notify users about published event:",
          notificationError
        );
      }
    }

    return Response.json(
      { success: true, message: "Event created successfully.", event },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create event error:", error);

    return Response.json(
      { success: false, message: "Unable to create event." },
      { status: 500, headers }
    );
  }
}
