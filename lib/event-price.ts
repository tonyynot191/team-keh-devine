import { formatNaira } from "@/lib/format-naira";

type PricedTicket = {
  eventId: number;
  isActive: boolean;
  quantity: number;
  priceKobo: number;
  salesStart: Date | string | null;
  salesEnd: Date | string | null;
};

// The price an attendee can buy at right now, or null if nothing is on sale.
export function eventPriceLabel(
  tickets: PricedTicket[],
  eventId: number,
  ticketSalesEnabled: boolean
) {
  const now = Date.now();
  const prices = tickets
    .filter(
      (ticket) =>
        ticket.eventId === eventId &&
        ticket.isActive &&
        ticket.quantity > 0 &&
        (!ticket.salesStart || new Date(ticket.salesStart).getTime() <= now) &&
        (!ticket.salesEnd || new Date(ticket.salesEnd).getTime() >= now) &&
        (ticketSalesEnabled || ticket.priceKobo === 0)
    )
    .map((ticket) => ticket.priceKobo);
  if (prices.length === 0) return null;

  const lowest = Math.min(...prices);
  return lowest === Math.max(...prices) ? formatNaira(lowest) : `From ${formatNaira(lowest)}`;
}
