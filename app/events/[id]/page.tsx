import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/src/prisma/db";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";
import TicketRegistration from "./TicketRegistration";

function formatDate(value: Date | string) {
  return new Date(value).toLocaleString("en-NG", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });
}

function formatPrice(priceKobo: number) {
  if (priceKobo === 0) return "Free";

  return `\u20A6${(priceKobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function EventDetails({
  params,
  basePath,
}: {
  params: Promise<{ id: string }>;
  basePath: string;
}) {
  await connection();

  const { id } = await params;
  const eventId = Number(id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    notFound();
  }

    const settings = await getEventsTicketingSettings();

  if (!settings.publicEventPublishingEnabled) {
    notFound();
  }

  const event = await db.orm.public.Event
    .where({ id: eventId })
    .first();

  if (!event || event.status !== "PUBLISHED") {
    notFound();
  }

  const allMedia = await db.orm.public.MediaAsset.all();
  const allTicketTypes = await db.orm.public.TicketType.all();

  const media = allMedia
    .filter((item) => item.eventId === eventId)
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) {
        return a.isFeatured ? -1 : 1;
      }

      return a.sortOrder - b.sortOrder;
    });

  const ticketTypes = allTicketTypes
    .filter((ticket) => ticket.eventId === eventId && ticket.isActive)
    .sort((a, b) => a.priceKobo - b.priceKobo);

  const now = Date.now();

  const availableTicketTypes = ticketTypes.filter((ticket) => {
    const beforeSales =
      ticket.salesStart &&
      new Date(ticket.salesStart).getTime() > now;

    const afterSales =
      ticket.salesEnd &&
      new Date(ticket.salesEnd).getTime() < now;

    return !beforeSales && !afterSales && ticket.quantity > 0;
  });

      const registrationEnabled = settings.attendeeRegistrationEnabled;

  const registrationTicketTypes = availableTicketTypes
    .filter(
      (ticket) => settings.ticketSalesEnabled || ticket.priceKobo === 0
    )
    .map((ticket) => ({
      id: ticket.id,
      name: ticket.name,
      description: ticket.description,
      priceKobo: ticket.priceKobo,
      quantity: ticket.quantity,
      salesStart: ticket.salesStart
        ? new Date(ticket.salesStart).toISOString()
        : null,
      salesEnd: ticket.salesEnd
        ? new Date(ticket.salesEnd).toISOString()
        : null,
    }));

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-16 text-white">
        <div className="mx-auto max-w-6xl">
          <Link
            href={basePath}
            className="text-sm font-medium text-blue-200 hover:text-white"
          >
            Back to Events
          </Link>

          <div className="mt-8">
            <span className="inline-flex max-w-full break-words rounded-full bg-blue-700 px-3 py-1 text-sm font-medium text-blue-100">
              {event.category}
            </span>

            <h1 className="mt-5 break-words text-3xl font-bold md:text-5xl">
              {event.title}
            </h1>

            <p className="mt-5 max-w-3xl whitespace-pre-wrap text-lg leading-8 text-blue-100">
              {event.description}
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-3">
          <div className="min-w-0 space-y-8 lg:col-span-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900">
                Event Information
              </h2>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-500">Venue</p>
                  <p className="mt-1 break-words font-semibold text-gray-900">
                    {event.venue}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Start date
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {formatDate(event.startDate)}
                  </p>
                </div>

                {event.endDate && (
                  <div>
                    <p className="text-sm font-medium text-gray-500">
                      End date
                    </p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatDate(event.endDate)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {media.length > 0 && (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-gray-900">
                  Event Gallery
                </h2>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {media.map((item) => (
                    <div
                      key={item.id}
                      className="min-w-0 overflow-hidden rounded-xl border border-gray-100"
                    >
                      {item._type === "IMAGE"? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={item.url}
                            alt={item.altText || event.title}
                            className="h-64 w-full object-cover"
                          />
                        </a>
                      ) : (
                        <div className="flex min-h-48 flex-col justify-center bg-gray-100 p-5">
                          <div className="text-3xl">Video</div>

                          <p className="mt-2 font-semibold text-gray-900">
                            Event video
                          </p>

                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 inline-flex text-sm font-semibold text-blue-700 hover:underline"
                          >
                            Watch video
                          </a>
                        </div>
                      )}

                      {item.caption && (
                        <p className="break-words p-3 text-sm text-gray-600">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="min-w-0">
            <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 className="text-xl font-bold text-gray-900">
                Tickets & Registration
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                Select your ticket category and register for this event.
              </p>

              {ticketTypes.length === 0 ? (
                <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                  Ticket registration has not been opened for this event yet.
                </div>
              ) : availableTicketTypes.length === 0 ? (
                <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                  There are currently no tickets available for registration.
                </div>
              ) : (
                <>
                  <div className="mt-6 space-y-4">
                    {ticketTypes.map((ticket) => {
                      const beforeSales =
                        ticket.salesStart &&
                        new Date(ticket.salesStart).getTime() > now;

                      const afterSales =
                        ticket.salesEnd &&
                        new Date(ticket.salesEnd).getTime() < now;

                      const unavailable =
                        Boolean(beforeSales || afterSales) ||
                        ticket.quantity <= 0;

                      return (
                        <div
                          key={ticket.id}
                          className="min-w-0 rounded-xl border border-gray-200 p-4"
                        >
                          <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                            <h3 className="min-w-0 flex-1 break-words font-bold text-gray-900 [overflow-wrap:anywhere]">
                              {ticket.name}
                            </h3>

                            <span className="shrink-0 whitespace-nowrap font-bold text-blue-800">
                              {formatPrice(ticket.priceKobo)}
                            </span>
                          </div>

                          {ticket.description && (
                            <p className="mt-2 break-words text-sm leading-6 text-gray-600">
                              {ticket.description}
                            </p>
                          )}

                          <p className="mt-3 text-xs text-gray-500">
                            {ticket.quantity > 0
                              ? `${ticket.quantity.toLocaleString()} ticket(s) allocated`
                              : "No tickets currently available"}
                          </p>

                          {ticket.salesStart && (
                            <p className="mt-2 text-xs text-gray-500">
                              Sales open: {formatDate(ticket.salesStart)}
                            </p>
                          )}

                          {ticket.salesEnd && (
                            <p className="mt-1 text-xs text-gray-500">
                              Sales close: {formatDate(ticket.salesEnd)}
                            </p>
                          )}

                          <p
                            className={`mt-3 text-xs font-semibold ${
                              unavailable ? "text-red-600" : "text-green-700"
                            }`}
                          >
                            {beforeSales
                              ? "Sales have not opened"
                              : afterSales
                                ? "Sales have closed"
                                : ticket.quantity <= 0
                                  ? "Unavailable"
                                  : "Available"}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                                    {!registrationEnabled ? (
                    <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                      Attendee registration is temporarily unavailable.
                    </div>
                  ) : registrationTicketTypes.length === 0 ? (
                    <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                      {settings.ticketSalesEnabled
                        ? "There are currently no tickets available for registration."
                        : "Paid ticket sales are currently disabled. No free tickets are available."}
                    </div>
                  ) : (
                    <TicketRegistration
                      eventId={eventId}
                      ticketTypes={registrationTicketTypes}
                      maxTicketsPerOrder={settings.maxTicketsPerOrder}
                      allowMultipleTickets={settings.allowMultipleTickets}
                      loginHref={basePath === "/app/events" ? "/app/login?next=%2Fapp%2Fevents" : "/login"}
                    />
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function EventDetailsPage({
  params,
  basePath = "/events",
}: {
  params: Promise<{ id: string }>;
  basePath?: string;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 px-6 py-20">
          <div className="mx-auto max-w-6xl rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
            Loading event details...
          </div>
        </main>
      }
    >
      <EventDetails params={params} basePath={basePath} />
    </Suspense>
  );
}




