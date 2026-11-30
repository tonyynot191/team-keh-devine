import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";


function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const eventId = Number(rawId);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      return json({ error: "Invalid event ID." }, 400);
    }

    const event = await db.orm.public.Event.where({ id: eventId }).first();
    if (!event) return json({ error: "Event not found." }, 404);

    const allTypes = await db.orm.public.TicketType.all();
    const ticketTypes = allTypes.filter((item) => item.eventId === eventId);

    return json({ ticketTypes });
  } catch (error) {
    console.error("Ticket type GET error:", error);
    return json({ error: "Unable to load ticket types." }, 500);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const eventId = Number(rawId);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      return json({ error: "Invalid event ID." }, 400);
    }

    const event = await db.orm.public.Event.where({ id: eventId }).first();
    if (!event) return json({ error: "Event not found." }, 404);

    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const description = body.description
      ? String(body.description).trim()
      : null;
    const priceKobo = Number(body.priceKobo);
    const quantity = Number(body.quantity);

    const salesStart = body.salesStart ? new Date(body.salesStart) : null;
    const salesEnd = body.salesEnd ? new Date(body.salesEnd) : null;

    if (!name || name.length > 100) {
      return json({ error: "Ticket name is required (maximum 100 characters)." }, 400);
    }

    if (
      !Number.isSafeInteger(priceKobo) ||
      priceKobo < 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      return json({ error: "Invalid ticket price or quantity." }, 400);
    }

    if (
      (salesStart && !Number.isFinite(salesStart.getTime())) ||
      (salesEnd && !Number.isFinite(salesEnd.getTime())) ||
      (salesStart && salesEnd && salesEnd < salesStart)
    ) {
      return json({ error: "Invalid ticket sales dates." }, 400);
    }

    const ticketType = await db.orm.public.TicketType.create({
      name,
      description,
      priceKobo,
      currency: "NGN",
      quantity,
      salesStart,
      salesEnd,
      isActive: body.isActive !== false,
      eventId,
    });

    return json({ ticketType }, 201);
  } catch (error) {
    console.error("Ticket type POST error:", error);
    return json({ error: "Unable to create ticket type." }, 500);
  }
}