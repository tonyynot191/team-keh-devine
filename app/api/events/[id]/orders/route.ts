import { NextRequest, NextResponse } from "next/server";
import { randomBytes, randomUUID } from "crypto";
import { Client } from "pg";
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";

const headers = { "Cache-Control": "no-store, private" };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers });
}

async function expireOldOrders(client: Client) {
  const expired = await client.query(
    `UPDATE "TicketOrder"
     SET "status" = 'EXPIRED',
         "paymentStatus" = 'EXPIRED',
         "updatedAt" = NOW()
     WHERE "status" = 'PENDING_PAYMENT'
       AND "paymentStatus" = 'PENDING'
       AND "expiresAt" IS NOT NULL
       AND "expiresAt" <= NOW()
     RETURNING "id"`
  );

  const ids = expired.rows.map((row) => row.id);

  if (ids.length > 0) {
    await client.query(
      `UPDATE "EventTicket"
       SET "status" = 'EXPIRED',
           "updatedAt" = NOW()
       WHERE "orderId" = ANY($1::int[])
         AND "status" = 'PENDING_PAYMENT'`,
      [ids]
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user =
    request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) return json({ error: "Please log in to register." }, 401);
  if (user.role !== "STUDENT") {
    return json({ error: "Only student accounts can register for tickets." }, 403);
  }
  let settings;

try {
  settings = await getEventsTicketingSettings();
} catch (error) {
  console.error("Unable to load event ticketing settings:", error);
  return json({ error: "Unable to verify ticket registration settings." }, 500);
}

if (!settings.attendeeRegistrationEnabled) {
  return json({ error: "Attendee registration is currently disabled." }, 403);
}

  const { id } = await context.params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return json({ error: "Invalid event." }, 400);
  }

  let body: { ticketTypeId?: unknown; quantity?: unknown };

  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const ticketTypeId = Number(body.ticketTypeId);
  const quantity = Number(body.quantity);

  if (
  !Number.isSafeInteger(ticketTypeId) ||
  ticketTypeId < 1 ||
  !Number.isSafeInteger(quantity) ||
  quantity < 1 ||
  quantity > settings.maxTicketsPerOrder ||
  (!settings.allowMultipleTickets && quantity > 1)
) {
  return json(
    {
      error: !settings.allowMultipleTickets && quantity > 1
        ? "Only one ticket is allowed per order."
        : `Choose a valid ticket type and quantity between 1 and ${settings.maxTicketsPerOrder}.`,
    },
    400
  );
}

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    await client.query("BEGIN");

    // Clear expired reservations before calculating availability.
    await expireOldOrders(client);

    // Lock the ticket type so concurrent purchases cannot oversell it.
    const ticketResult = await client.query(
      `SELECT
         tt."id",
         tt."name",
         tt."priceKobo",
         tt."quantity",
         tt."isActive",
         tt."salesStart",
         tt."salesEnd",
         e."id" AS "eventId",
         e."title" AS "eventTitle",
         e."status" AS "eventStatus"
       FROM "TicketType" tt
       INNER JOIN "Event" e ON e."id" = tt."eventId"
       WHERE tt."id" = $1
         AND tt."eventId" = $2
       FOR UPDATE OF tt`,
      [ticketTypeId, eventId]
    );

    if (ticketResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return json({ error: "Ticket type not found for this event." }, 404);
    }

    const ticketType = ticketResult.rows[0];

    if (ticketType.eventStatus !== "PUBLISHED" || !ticketType.isActive) {
      await client.query("ROLLBACK");
      return json({ error: "Tickets are not currently available." }, 409);
    }

    const now = new Date();

    if (ticketType.salesStart && new Date(ticketType.salesStart) > now) {
      await client.query("ROLLBACK");
      return json({ error: "Ticket sales have not started." }, 409);
    }

    if (ticketType.salesEnd && new Date(ticketType.salesEnd) <= now) {
      await client.query("ROLLBACK");
      return json({ error: "Ticket sales have ended." }, 409);
    }

    const inventoryResult = await client.query(
      `SELECT COUNT(*)::int AS "reserved"
       FROM "EventTicket"
       WHERE "ticketTypeId" = $1
         AND "status" IN ('PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN')`,
      [ticketTypeId]
    );

    const reserved = inventoryResult.rows[0].reserved as number;
    const available = Number(ticketType.quantity) - reserved;

    if (available < quantity) {
      await client.query("ROLLBACK");
      return json(
        { error: `Only ${Math.max(0, available)} ticket(s) remain available.` },
        409
      );
    }

    const priceKobo = Number(ticketType.priceKobo);
    const totalAmountKobo = priceKobo * quantity;
    if (Number(ticketType.priceKobo) > 0 && !settings.ticketSalesEnabled) {
  await client.query("ROLLBACK");
  return json({ error: "Paid ticket sales are currently disabled." }, 403);
}

    if (!Number.isSafeInteger(totalAmountKobo)) {
      await client.query("ROLLBACK");
      return json({ error: "Ticket amount is invalid." }, 400);
    }

    const isFree = totalAmountKobo === 0;
    const orderNumber = `TKD-${randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;
    const expiresAt = isFree ? null : new Date(Date.now() + 20 * 60 * 1000);

    const purchaserName =
      typeof user.name === "string" && user.name.trim()
        ? user.name.trim()
        : user.email;

    const orderResult = await client.query(
      `INSERT INTO "TicketOrder" (
         "orderNumber",
         "totalAmountKobo",
         "currency",
         "status",
         "paymentStatus",
         "paymentProvider",
         "purchaserName",
         "purchaserEmail",
         "eventId",
         "userId",
         "expiresAt",
         "createdAt",
         "updatedAt"
       )
       VALUES ($1, $2, 'NGN', $3, $4, 'NONE', $5, $6, $7, $8, $9, NOW(), NOW())
       RETURNING "id", "orderNumber", "totalAmountKobo", "status",
                 "paymentStatus", "expiresAt"`,
      [
        orderNumber,
        totalAmountKobo,
        isFree ? "CONFIRMED" : "PENDING_PAYMENT",
        isFree ? "NOT_REQUIRED" : "PENDING",
        purchaserName,
        user.email,
        eventId,
        user.id,
        expiresAt,
      ]
    );

    const order = orderResult.rows[0];
    const tickets = [];

    for (let index = 0; index < quantity; index++) {
      const ticketNumber = `TK-${randomUUID().replace(/-/g, "").slice(0, 14).toUpperCase()}`;
      const qrToken = randomBytes(32).toString("hex");

      const created = await client.query(
        `INSERT INTO "EventTicket" (
           "ticketNumber",
           "qrToken",
           "status",
           "eventId",
           "ticketTypeId",
           "orderId",
           "createdAt",
           "updatedAt"
         )
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
         RETURNING "id", "ticketNumber", "status", "qrToken"`,
        [
          ticketNumber,
          qrToken,
          isFree ? "CONFIRMED" : "PENDING_PAYMENT",
          eventId,
          ticketTypeId,
          order.id,
        ]
      );

      tickets.push(created.rows[0]);
    }

    await client.query("COMMIT");

    return json(
      {
        success: true,
        message: isFree
          ? "Your free tickets have been registered."
          : "Your order has been reserved. Payment is not yet available.",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          totalAmountKobo: order.totalAmountKobo,
          status: order.status,
          paymentStatus: order.paymentStatus,
          expiresAt: order.expiresAt,
        },
        event: { id: eventId, title: ticketType.eventTitle },
        ticketType: { id: ticketType.id, name: ticketType.name },
        tickets: tickets.map((ticket: {
          id: number;
          ticketNumber: string;
          status: string;
          qrToken: string;
        }) => ({
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          status: ticket.status,
          qrToken: ticket.qrToken,
        })),
      },
      201
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Student ticket order error:", error);
    return json({ error: "Unable to create your ticket order." }, 500);
  } finally {
    await client.end().catch(() => undefined);
  }
}