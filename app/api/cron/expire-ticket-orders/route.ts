import { NextRequest, NextResponse } from "next/server";
import { Client } from "pg";


function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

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
         RETURNING "id"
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
         (SELECT COUNT(*)::int FROM expired_tickets) AS "expiredTickets"`
    );

    return json({
      success: true,
      message: "Expired ticket reservations processed.",
      expiredOrders: result.rows[0].expiredOrders,
      expiredTickets: result.rows[0].expiredTickets,
    });
  } catch (error) {
    console.error("Ticket expiry processing error:", error);
    return json({ error: "Unable to process expired orders." }, 500);
  } finally {
    await client.end().catch(() => undefined);
  }
}