import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";


function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return json({ error: "Invalid ticket type ID." }, 400);
    }

    const existing = await db.orm.public.TicketType.where({ id }).first();
    if (!existing) return json({ error: "Ticket type not found." }, 404);

    const body = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 100) {
        return json({ error: "Invalid ticket name." }, 400);
      }
      updates.name = name;
    }

    if (body.description !== undefined) {
      updates.description = body.description
        ? String(body.description).trim()
        : null;
    }

    if (body.priceKobo !== undefined) {
      const price = Number(body.priceKobo);
      if (!Number.isSafeInteger(price) || price < 0) {
        return json({ error: "Invalid ticket price." }, 400);
      }
      updates.priceKobo = price;
    }

    if (body.quantity !== undefined) {
      const quantity = Number(body.quantity);
      if (!Number.isSafeInteger(quantity) || quantity < 0) {
        return json({ error: "Invalid ticket quantity." }, 400);
      }
      updates.quantity = quantity;
    }

    if (body.salesStart !== undefined) {
      const value = body.salesStart ? new Date(body.salesStart) : null;
      if (value && !Number.isFinite(value.getTime())) {
        return json({ error: "Invalid sales start date." }, 400);
      }
      updates.salesStart = value;
    }

    if (body.salesEnd !== undefined) {
      const value = body.salesEnd ? new Date(body.salesEnd) : null;
      if (value && !Number.isFinite(value.getTime())) {
        return json({ error: "Invalid sales end date." }, 400);
      }
      updates.salesEnd = value;
    }

    if (body.isActive !== undefined) {
      updates.isActive = body.isActive === true;
    }

    const nextStart =
      (updates.salesStart as Date | null | undefined) ?? existing.salesStart;
    const nextEnd =
      (updates.salesEnd as Date | null | undefined) ?? existing.salesEnd;

    if (nextStart && nextEnd && nextEnd < nextStart) {
      return json({ error: "Sales end must be after sales start." }, 400);
    }

    const ticketType = await db.orm.public.TicketType
      .where({ id })
      .update(updates);

    return json({ ticketType });
  } catch (error) {
    console.error("Ticket type PATCH error:", error);
    return json({ error: "Unable to update ticket type." }, 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return json({ error: "Unauthorized." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Forbidden." }, 403);

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return json({ error: "Invalid ticket type ID." }, 400);
    }

    const existing = await db.orm.public.TicketType.where({ id }).first();
    if (!existing) return json({ error: "Ticket type not found." }, 404);

    const allTickets = await db.orm.public.EventTicket.all();
    const hasTickets = allTickets.some((ticket) => ticket.ticketTypeId === id);

    if (hasTickets) {
      return json(
        { error: "This ticket type has ticket records. Deactivate it instead to preserve ticket history." },
        409
      );
    }

    await db.orm.public.TicketType.where({ id }).delete();

    return json({ success: true });
  } catch (error) {
    console.error("Ticket type DELETE error:", error);
    return json({ error: "Unable to delete ticket type." }, 500);
  }
}