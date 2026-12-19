
import { NextRequest, NextResponse } from "next/server";
import { Client } from "pg";
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";
import {
  createNotification,
  notifyAdministrators,
} from "@/lib/notifications";

const headers = { "Cache-Control": "no-store, private" };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers });
}

async function sendTicketNotifications(input: {
  userId: number;
  orderNumber: string;
  eventId: number;
  expired: boolean;
}) {
  const {
    userId,
    orderNumber,
    eventId,
    expired,
  } = input;

  const title = expired
    ? "Ticket Order Expired"
    : "Ticket Order Cancelled";

  const studentMessage = expired
    ? `Your ticket order ${orderNumber} has expired. The reserved ticket spaces have been released.`
    : `Your ticket order ${orderNumber} has been successfully cancelled. The reserved ticket spaces have been released.`;

  const adminMessage = expired
    ? `Ticket order ${orderNumber} has expired. Its reserved ticket spaces have been released.`
    : `Ticket order ${orderNumber} has been cancelled by the student. Its reserved ticket spaces have been released.`;

  const results = await Promise.allSettled([
    createNotification({
      userId,
      title,
      message: studentMessage,
      type: "TICKET",
      link: `/events/${eventId}`,
    }),

    notifyAdministrators({
      excludeUserId: userId,
      title,
      message: adminMessage,
      type: "TICKET",
      link: `/events/${eventId}`,
    }),
  ]);

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        index === 0
          ? "Unable to create student ticket notification:"
          : "Unable to notify administrators about ticket order:",
        result.reason
      );
    }
  });
}

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user =
    _request.headers.get("x-team-keh-client") === "app"
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

  if (!user) {
    return json({ error: "Authentication required." }, 401);
  }

  if (user.role !== "STUDENT") {
    return json(
      { error: "Only students can cancel their own orders." },
      403
    );
  }

  const { id } = await context.params;
  const orderId = Number(id);

  if (!Number.isSafeInteger(orderId) || orderId < 1) {
    return json({ error: "Invalid order." }, 400);
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT
         o."id",
         o."eventId",
         o."orderNumber",
         o."status",
         o."paymentStatus",
         o."expiresAt",
         e."startDate"
       FROM "TicketOrder" o
       INNER JOIN "Event" e ON e."id" = o."eventId"
       WHERE o."id" = $1 AND o."userId" = $2
       FOR UPDATE OF o`,
      [orderId, user.id]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");
      return json({ error: "Order not found." }, 404);
    }

    const order = result.rows[0];

    if (
      order.status !== "PENDING_PAYMENT" ||
      order.paymentStatus !== "PENDING"
    ) {
      await client.query("ROLLBACK");
      return json(
        { error: "Only unpaid pending orders can be cancelled." },
        409
      );
    }

    // Handle orders that have already expired.
    if (
      order.expiresAt &&
      new Date(order.expiresAt) <= new Date()
    ) {
      await client.query(
        `UPDATE "TicketOrder"
         SET "status" = 'EXPIRED',
             "paymentStatus" = 'EXPIRED',
             "updatedAt" = NOW()
         WHERE "id" = $1`,
        [orderId]
      );

      await client.query(
        `UPDATE "EventTicket"
         SET "status" = 'EXPIRED',
             "updatedAt" = NOW()
         WHERE "orderId" = $1
           AND "status" = 'PENDING_PAYMENT'`,
        [orderId]
      );

      await client.query("COMMIT");

      await sendTicketNotifications({
        userId: user.id,
        orderNumber: String(order.orderNumber),
        eventId: Number(order.eventId),
        expired: true,
      });

      return json(
        { error: "This order has expired." },
        409
      );
    }

    const settings = await getEventsTicketingSettings();

    if (!settings.bookingCancellationEnabled) {
      await client.query("ROLLBACK");

      return json(
        {
          error:
            "Booking cancellation is currently disabled by the administrator.",
        },
        403
      );
    }

    const eventStart = new Date(order.startDate);

    const cancellationDeadline =
      eventStart.getTime() -
      settings.cancellationDeadlineHours * 60 * 60 * 1000;

    if (Date.now() > cancellationDeadline) {
      await client.query("ROLLBACK");

      return json(
        {
          error: `Cancellations must be made at least ${settings.cancellationDeadlineHours} hour(s) before the event starts.`,
        },
        409
      );
    }

    await client.query(
      `UPDATE "TicketOrder"
       SET "status" = 'CANCELLED',
           "paymentStatus" = 'CANCELLED',
           "updatedAt" = NOW()
       WHERE "id" = $1`,
      [orderId]
    );

    await client.query(
      `UPDATE "EventTicket"
       SET "status" = 'CANCELLED',
           "updatedAt" = NOW()
       WHERE "orderId" = $1
         AND "status" = 'PENDING_PAYMENT'`,
      [orderId]
    );

    await client.query("COMMIT");

    await sendTicketNotifications({
      userId: user.id,
      orderNumber: String(order.orderNumber),
      eventId: Number(order.eventId),
      expired: false,
    });

    return json({
      success: true,
      message:
        "Your unpaid order has been cancelled and its ticket spaces released.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);

    console.error("Ticket order cancellation error:", error);

    return json(
      { error: "Unable to cancel this order." },
      500
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}
