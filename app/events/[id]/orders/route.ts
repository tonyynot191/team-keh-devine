
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, randomUUID } from "crypto";
import { Client } from "pg";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";
import {
  createNotification,
  notifyAdministrators,
} from "@/lib/notifications";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return json({ error: "Please log in to register for this event." }, 401);
  }

  if (user.role !== "STUDENT") {
    return json(
      { error: "Only student accounts can register for event tickets." },
      403
    );
  }

  let settings;

  try {
    settings = await getEventsTicketingSettings();
  } catch (error) {
    console.error("Unable to load ticketing settings:", error);

    return json(
      { error: "Ticket registration is temporarily unavailable." },
      500
    );
  }

  if (!settings.attendeeRegistrationEnabled) {
    return json(
      { error: "Attendee registration is currently disabled." },
      403
    );
  }

  if (!settings.publicEventPublishingEnabled) {
    return json(
      { error: "Event registration is currently unavailable." },
      403
    );
  }

  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return json({ error: "Invalid event." }, 400);
  }

  let body: { ticketTypeId?: unknown; quantity?: unknown };

  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request data." }, 400);
  }

  const ticketTypeId = Number(body.ticketTypeId);
  const quantity = Number(body.quantity);

  if (!Number.isSafeInteger(ticketTypeId) || ticketTypeId <= 0) {
    return json({ error: "Select a valid ticket category." }, 400);
  }

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > settings.maxTicketsPerOrder ||
    (!settings.allowMultipleTickets && quantity > 1)
  ) {
    return json(
      {
        error: !settings.allowMultipleTickets
          ? "Only one ticket is allowed per order."
          : `You can register for between 1 and ${settings.maxTicketsPerOrder} tickets per order.`,
      },
      400
    );
  }

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing.");

    return json(
      { error: "Ticket registration is temporarily unavailable." },
      500
    );
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    await client.query("BEGIN");

    // Lock this ticket category so concurrent orders cannot oversell it.
    const ticketResult = await client.query(
      `
        SELECT
          tt."id",
          tt."name",
          tt."priceKobo",
          tt."quantity",
          tt."salesStart",
          tt."salesEnd",
          tt."isActive",
          tt."eventId",
          e."title" AS "eventTitle",
          e."status" AS "eventStatus",
          e."startDate" AS "eventStartDate"
        FROM "TicketType" tt
        INNER JOIN "Event" e ON e."id" = tt."eventId"
        WHERE tt."id" = $1
          AND tt."eventId" = $2
        FOR UPDATE OF tt
      `,
      [ticketTypeId, eventId]
    );

    if (ticketResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return json({ error: "Ticket category not found." }, 404);
    }

    const ticketType = ticketResult.rows[0];
    const now = new Date();

    if (ticketType.eventStatus !== "PUBLISHED") {
      await client.query("ROLLBACK");

      return json(
        { error: "This event is not available for registration." },
        404
      );
    }

    if (!ticketType.isActive) {
      await client.query("ROLLBACK");

      return json(
        { error: "This ticket category is no longer active." },
        400
      );
    }

    if (
      ticketType.eventStartDate &&
      new Date(ticketType.eventStartDate).getTime() <= now.getTime()
    ) {
      await client.query("ROLLBACK");

      return json(
        { error: "Registration for this event has closed." },
        400
      );
    }

    if (
      ticketType.salesStart &&
      new Date(ticketType.salesStart).getTime() > now.getTime()
    ) {
      await client.query("ROLLBACK");

      return json(
        { error: "Ticket sales have not opened yet." },
        400
      );
    }

    if (
      ticketType.salesEnd &&
      new Date(ticketType.salesEnd).getTime() < now.getTime()
    ) {
      await client.query("ROLLBACK");

      return json(
        { error: "Ticket sales have closed." },
        400
      );
    }

    const soldResult = await client.query(
      `
        SELECT COUNT(*)::integer AS "sold"
        FROM "EventTicket"
        WHERE "ticketTypeId" = $1
      `,
      [ticketTypeId]
    );

    const sold = Number(soldResult.rows[0]?.sold ?? 0);
    const remaining = Number(ticketType.quantity) - sold;

    if (remaining < quantity) {
      await client.query("ROLLBACK");

      return json(
        {
          error: "Not enough tickets remain in this category.",
          available: Math.max(0, remaining),
        },
        409
      );
    }

    const priceKobo = Number(ticketType.priceKobo);
    const totalAmountKobo = priceKobo * quantity;

    if (
      !Number.isSafeInteger(priceKobo) ||
      priceKobo < 0 ||
      !Number.isSafeInteger(totalAmountKobo)
    ) {
      await client.query("ROLLBACK");

      return json(
        { error: "Invalid ticket pricing configuration." },
        500
      );
    }

    const isFree = totalAmountKobo === 0;

    if (!isFree && !settings.ticketSalesEnabled) {
      await client.query("ROLLBACK");

      return json(
        { error: "Paid ticket sales are currently disabled." },
        403
      );
    }

    const orderStatus = isFree ? "CONFIRMED" : "PENDING_PAYMENT";
    const paymentStatus = isFree ? "NOT_REQUIRED" : "PENDING";
    const ticketStatus = isFree ? "CONFIRMED" : "PENDING_PAYMENT";

    const orderNumber = `TKD-${randomUUID()
      .replace(/-/g, "")
      .toUpperCase()}`;

    const orderResult = await client.query(
      `
        INSERT INTO "TicketOrder" (
          "orderNumber",
          "totalAmountKobo",
          "currency",
          "status",
          "paymentStatus",
          "paymentProvider",
          "purchaserName",
          "purchaserEmail",
          "eventId",
          "userId"
        )
        VALUES ($1, $2, 'NGN', $3, $4, 'NONE', $5, $6, $7, $8)
        RETURNING
          "id",
          "orderNumber",
          "totalAmountKobo",
          "status",
          "paymentStatus",
          "createdAt"
      `,
      [
        orderNumber,
        totalAmountKobo,
        orderStatus,
        paymentStatus,
        user.name,
        user.email,
        eventId,
        user.id,
      ]
    );

    const order = orderResult.rows[0];
    const tickets = [];

    for (let i = 0; i < quantity; i++) {
      const ticketNumber =
        `TKD-${eventId}-${randomBytes(6).toString("hex").toUpperCase()}`;

      const qrToken = randomBytes(32).toString("hex");

      const ticketResult = await client.query(
        `
          INSERT INTO "EventTicket" (
            "ticketNumber",
            "qrToken",
            "status",
            "eventId",
            "ticketTypeId",
            "orderId"
          )
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING
            "id",
            "ticketNumber",
            "qrToken",
            "status",
            "createdAt"
        `,
        [
          ticketNumber,
          qrToken,
          ticketStatus,
          eventId,
          ticketTypeId,
          order.id,
        ]
      );

      tickets.push(ticketResult.rows[0]);
    }

    // Commit the booking before attempting notifications.
    await client.query("COMMIT");

    const studentNotification = createNotification({
      userId: user.id,
      title: isFree
        ? "Ticket Registration Confirmed"
        : "Ticket Order Reserved",
      message: isFree
        ? `Your registration for ${ticketType.eventTitle} is confirmed. Your order number is ${order.orderNumber}.`
        : `Your ticket order for ${ticketType.eventTitle} has been reserved. Complete payment when payment becomes available. Your order number is ${order.orderNumber}.`,
      type: "TICKET",
      link: `/events/${eventId}`,
    });

    const administratorNotification = notifyAdministrators({
      excludeUserId: user.id,
      title: isFree
        ? "New Free Ticket Registration"
        : "New Ticket Order",
      message: isFree
        ? `A new free registration has been confirmed for ${ticketType.eventTitle}. Order: ${order.orderNumber}. Tickets: ${quantity}.`
        : `A new ticket order for ${ticketType.eventTitle} is awaiting payment. Order: ${order.orderNumber}. Tickets: ${quantity}.`,
      type: "TICKET",
      link: `/events/${eventId}`,
    });

    const notificationResults = await Promise.allSettled([
      studentNotification,
      administratorNotification,
    ]);

    notificationResults.forEach((result, index) => {
      if (result.status === "rejected") {
        console.error(
          index === 0
            ? "Unable to create student ticket notification:"
            : "Unable to notify administrators about the new ticket order:",
          result.reason
        );
      }
    });

    return json(
      {
        success: true,
        message: isFree
          ? "Your free ticket registration is confirmed."
          : "Your order has been created. Payment is not yet completed.",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          totalAmountKobo: order.totalAmountKobo,
          status: order.status,
          paymentStatus: order.paymentStatus,
          createdAt: order.createdAt,
        },
        event: {
          id: eventId,
          title: ticketType.eventTitle,
        },
        ticketType: {
          id: ticketType.id,
          name: ticketType.name,
        },
        tickets,
      },
      201
    );
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // The transaction may already have been rolled back.
    }

    console.error("Student ticket order error:", error);

    return json(
      {
        error:
          "Unable to complete ticket registration. Please try again.",
      },
      500
    );
  } finally {
    await client.end().catch((error) => {
      console.error("Ticket database connection close error:", error);
    });
  }
}
