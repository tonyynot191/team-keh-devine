
import { NextRequest, NextResponse } from "next/server";
import { Client } from "pg";
import { createNotification } from "@/lib/notifications";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

type ExpiredOrder = {
  id: number;
  userId: number;
  eventId: number;
  eventTitle: string | null;
};

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret || secret.length < 32) {
    console.error("CRON_SECRET is missing or too short.");
    return json({ error: "Expiry service is not configured." }, 503);
  }

  const authorization = request.headers.get("authorization");

  if (authorization !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized." }, 401);
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();

    const result = await client.query(
      `WITH expired_orders AS (
         UPDATE "TicketOrder"
         SET "status" = 'EXPIRED',
             "paymentStatus" = 'EXPIRED',
             "updatedAt" = NOW()
         WHERE "status" = 'PENDING_PAYMENT'
           AND "paymentStatus" = 'PENDING'
           AND "expiresAt" IS NOT NULL
           AND "expiresAt" <= NOW()
         RETURNING "id", "userId", "eventId"
       ),
       expired_tickets AS (
         UPDATE "EventTicket" AS ticket
         SET "status" = 'EXPIRED',
             "updatedAt" = NOW()
         FROM expired_orders AS orders
         WHERE ticket."orderId" = orders."id"
           AND ticket."status" = 'PENDING_PAYMENT'
         RETURNING ticket."id"
       )
       SELECT
         (SELECT COUNT(*)::int FROM expired_orders) AS "expiredOrders",
         (SELECT COUNT(*)::int FROM expired_tickets) AS "expiredTickets",
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', orders."id",
                 'userId', orders."userId",
                 'eventId', orders."eventId",
                 'eventTitle', events."title"
               )
             )
             FROM expired_orders AS orders
             LEFT JOIN "Event" AS events
               ON events."id" = orders."eventId"
           ),
           '[]'::json
         ) AS "orders"`
    );

    const expiredOrders = (
      Array.isArray(result.rows[0]?.orders)
        ? result.rows[0].orders
        : []
    ) as ExpiredOrder[];

    // The expiry update has completed before notifications are attempted.
    const notificationResults = await Promise.allSettled(
      expiredOrders.map((order) =>
        createNotification({
          userId: order.userId,
          title: "Ticket Reservation Expired",
          message: `Your unpaid reservation for ${
            order.eventTitle || "this event"
          } has expired because payment was not completed before the deadline.`,
          type: "TICKET",
          link: `/events/${order.eventId}`,
        })
      )
    );

    const failedNotifications = notificationResults.filter(
      (item) => item.status === "rejected"
    ).length;

    if (failedNotifications > 0) {
      console.error(
        `${failedNotifications} ticket expiry notification(s) failed.`
      );
    }

    return json({
      success: true,
      message: "Expired ticket reservations processed.",
      expiredOrders: result.rows[0].expiredOrders,
      expiredTickets: result.rows[0].expiredTickets,
      notificationsSent:
        notificationResults.length - failedNotifications,
      notificationFailures: failedNotifications,
    });
  } catch (error) {
    console.error("Ticket expiry processing error:", error);
    return json({ error: "Unable to process expired orders." }, 500);
  } finally {
    await client.end().catch(() => undefined);
  }
}
