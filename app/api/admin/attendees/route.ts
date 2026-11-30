import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { Client } from "pg";

const headers = { "Cache-Control": "no-store, private" };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers });
}

export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) return json({ error: "Authentication required." }, 401);
  if (user.role !== "ADMIN") return json({ error: "Administrator access required." }, 403);

  try {
    const [tickets, orders, events, ticketTypes, users] = await Promise.all([
      db.orm.public.EventTicket.all(),
      db.orm.public.TicketOrder.all(),
      db.orm.public.Event.all(),
      db.orm.public.TicketType.all(),
      db.orm.public.User.all(),
    ]);

    const eventMap = new Map(events.map((event) => [event.id, event.title]));
    const typeMap = new Map(ticketTypes.map((type) => [type.id, type.name]));
    const orderMap = new Map(orders.map((order) => [order.id, order]));
    const userMap = new Map(users.map((account) => [account.id, account]));

    const attendees = tickets.map((ticket) => {
      const order = orderMap.get(ticket.orderId);
      const account = order ? userMap.get(order.userId) : undefined;

      return {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
        checkedInAt: ticket.checkedInAt,
        createdAt: ticket.createdAt,
        eventId: ticket.eventId,
        eventTitle: eventMap.get(ticket.eventId) || "Unknown event",
        ticketType: typeMap.get(ticket.ticketTypeId) || "Unknown ticket",
        orderNumber: order?.orderNumber || "Unknown order",
        paymentStatus: order?.paymentStatus || "UNKNOWN",
        purchaserName: order?.purchaserName || account?.name || "Unknown",
        purchaserEmail: order?.purchaserEmail || account?.email || "",
      };
    });

    attendees.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return json({ success: true, attendees });
  } catch (error) {
    console.error("Admin attendee list error:", error);
    return json({ error: "Unable to load attendees." }, 500);
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();

  if (!user) return json({ error: "Authentication required." }, 401);
  if (user.role !== "ADMIN") return json({ error: "Administrator access required." }, 403);

  let client: Client | null = null;

  try {
    const body = await request.json();
    const token = typeof body.qrToken === "string" ? body.qrToken.trim() : "";

    if (!token || token.length < 20 || token.length > 200) {
      return json({ error: "A valid ticket QR token is required." }, 400);
    }

    client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE "EventTicket"
       SET "status" = 'CHECKED_IN',
           "checkedInAt" = NOW(),
           "updatedAt" = NOW()
       WHERE "qrToken" = $1
         AND "status" = 'CONFIRMED'
       RETURNING "id", "ticketNumber", "eventId", "ticketTypeId", "orderId", "checkedInAt"`,
      [token]
    );

    if (result.rowCount === 0) {
      const existing = await client.query(
        `SELECT "status" FROM "EventTicket" WHERE "qrToken" = $1 LIMIT 1`,
        [token]
      );

      await client.query("ROLLBACK");

      if (existing.rowCount === 0) {
        return json({ error: "Ticket not found. This QR code is not valid." }, 404);
      }

      const status = existing.rows[0].status as string;

      if (status === "CHECKED_IN") {
        return json({ error: "This ticket has already been checked in." }, 409);
      }

      if (status === "PENDING_PAYMENT") {
        return json({ error: "Payment is still pending. This ticket cannot be used for entry." }, 409);
      }

      return json({ error: `This ticket cannot be checked in. Current status: ${status}.` }, 409);
    }

    const ticket = result.rows[0];

    const [eventResult, typeResult, orderResult] = await Promise.all([
      client.query(`SELECT "title" FROM "Event" WHERE "id" = $1`, [ticket.eventId]),
      client.query(`SELECT "name" FROM "TicketType" WHERE "id" = $1`, [ticket.ticketTypeId]),
      client.query(`SELECT "orderNumber", "purchaserName", "purchaserEmail", "paymentStatus" FROM "TicketOrder" WHERE "id" = $1`, [ticket.orderId]),
    ]);

    await client.query("COMMIT");

    return json({
      success: true,
      message: "Ticket checked in successfully.",
      attendee: {
        ticketNumber: ticket.ticketNumber,
        eventTitle: eventResult.rows[0]?.title || "Unknown event",
        ticketType: typeResult.rows[0]?.name || "Unknown ticket",
        orderNumber: orderResult.rows[0]?.orderNumber || "",
        purchaserName: orderResult.rows[0]?.purchaserName || "",
        purchaserEmail: orderResult.rows[0]?.purchaserEmail || "",
        paymentStatus: orderResult.rows[0]?.paymentStatus || "",
        checkedInAt: ticket.checkedInAt,
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The transaction may already have been closed.
      }
    }

    console.error("Admin ticket check-in error:", error);
    return json({ error: "Unable to verify this ticket." }, 500);
  } finally {
    if (client) await client.end().catch(() => undefined);
  }
}