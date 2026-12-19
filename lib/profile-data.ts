import { db } from "@/src/prisma/db";

export type StudentOrder = {
  id: number;
  orderNumber: string;
  totalAmountKobo: number;
  status: string;
  paymentStatus: string;
  createdAt: Date;
  expiresAt: Date | null;
  eventTitle: string;
  tickets: Array<{
    id: number;
    ticketNumber: string;
    qrToken: string;
    status: string;
    ticketTypeName: string;
  }>;
};

// Loads only this student's orders and tickets.
export async function loadStudentOrders(userId: number): Promise<StudentOrder[]> {
  const orders = await db.orm.public.TicketOrder.where({ userId }).all();
  if (orders.length === 0) return [];

  const [events, ticketTypes, ticketGroups] = await Promise.all([
    db.orm.public.Event.all(),
    db.orm.public.TicketType.all(),
    Promise.all(
      orders.map((order) => db.orm.public.EventTicket.where({ orderId: order.id }).all())
    ),
  ]);

  return orders
    .map((order, index) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      totalAmountKobo: order.totalAmountKobo,
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      expiresAt: order.expiresAt,
      eventTitle: events.find((event) => event.id === order.eventId)?.title || "Event",
      tickets: ticketGroups[index].map((ticket) => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        qrToken: ticket.qrToken,
        status: ticket.status,
        ticketTypeName:
          ticketTypes.find((type) => type.id === ticket.ticketTypeId)?.name || "Event Ticket",
      })),
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
