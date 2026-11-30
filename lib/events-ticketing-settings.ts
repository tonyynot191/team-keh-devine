import { db } from "@/src/prisma/db";

export type EventsTicketingSettings = {
  eventCreationEnabled: boolean;
  publicEventPublishingEnabled: boolean;
  ticketSalesEnabled: boolean;
  attendeeRegistrationEnabled: boolean;
  requireLoginToPurchase: boolean;
  allowMultipleTickets: boolean;
  maxTicketsPerOrder: number;
  bookingCancellationEnabled: boolean;
  cancellationDeadlineHours: number;
  defaultCurrency: "NGN" | "USD" | "GBP";
};

export const DEFAULT_EVENTS_TICKETING_SETTINGS: EventsTicketingSettings = {
  eventCreationEnabled: true,
  publicEventPublishingEnabled: true,
  ticketSalesEnabled: true,
  attendeeRegistrationEnabled: true,
  requireLoginToPurchase: true,
  allowMultipleTickets: true,
  maxTicketsPerOrder: 5,
  bookingCancellationEnabled: false,
  cancellationDeadlineHours: 24,
  defaultCurrency: "NGN",
};

export async function getEventsTicketingSettings(): Promise<EventsTicketingSettings> {
  const row = await db.orm.public.PlatformSetting
    .where({ category: "EVENTS_TICKETING" })
    .first();

  if (!row) {
    return { ...DEFAULT_EVENTS_TICKETING_SETTINGS };
  }

  let stored: Record<string, unknown>;

  try {
    const parsed: unknown = JSON.parse(row.value);

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return { ...DEFAULT_EVENTS_TICKETING_SETTINGS };
    }

    stored = parsed as Record<string, unknown>;
  } catch {
    console.error("Invalid EVENTS_TICKETING settings JSON.");
    return { ...DEFAULT_EVENTS_TICKETING_SETTINGS };
  }

  const defaults = DEFAULT_EVENTS_TICKETING_SETTINGS;

  const currency =
    stored.defaultCurrency === "USD" || stored.defaultCurrency === "GBP"
      ? stored.defaultCurrency
      : "NGN";

  const maxTickets =
    typeof stored.maxTicketsPerOrder === "number" &&
    Number.isSafeInteger(stored.maxTicketsPerOrder)
      ? Math.min(100, Math.max(1, stored.maxTicketsPerOrder))
      : defaults.maxTicketsPerOrder;

  const cancellationHours =
    typeof stored.cancellationDeadlineHours === "number" &&
    Number.isSafeInteger(stored.cancellationDeadlineHours)
      ? Math.min(8760, Math.max(0, stored.cancellationDeadlineHours))
      : defaults.cancellationDeadlineHours;

  return {
    eventCreationEnabled:
      typeof stored.eventCreationEnabled === "boolean"
        ? stored.eventCreationEnabled
        : defaults.eventCreationEnabled,

    publicEventPublishingEnabled:
      typeof stored.publicEventPublishingEnabled === "boolean"
        ? stored.publicEventPublishingEnabled
        : defaults.publicEventPublishingEnabled,

    ticketSalesEnabled:
      typeof stored.ticketSalesEnabled === "boolean"
        ? stored.ticketSalesEnabled
        : defaults.ticketSalesEnabled,

    attendeeRegistrationEnabled:
      typeof stored.attendeeRegistrationEnabled === "boolean"
        ? stored.attendeeRegistrationEnabled
        : defaults.attendeeRegistrationEnabled,

    requireLoginToPurchase:
      typeof stored.requireLoginToPurchase === "boolean"
        ? stored.requireLoginToPurchase
        : defaults.requireLoginToPurchase,

    allowMultipleTickets:
      typeof stored.allowMultipleTickets === "boolean"
        ? stored.allowMultipleTickets
        : defaults.allowMultipleTickets,

    maxTicketsPerOrder: maxTickets,

    bookingCancellationEnabled:
      typeof stored.bookingCancellationEnabled === "boolean"
        ? stored.bookingCancellationEnabled
        : defaults.bookingCancellationEnabled,

    cancellationDeadlineHours: cancellationHours,
    defaultCurrency: currency,
  };
}
