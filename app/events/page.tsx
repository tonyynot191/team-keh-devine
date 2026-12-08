
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/src/prisma/db";
import { getEventsTicketingSettings } from "@/lib/events-ticketing-settings";

async function PublishedEvents({ basePath }: { basePath: string }) {
    await connection();

  const settings = await getEventsTicketingSettings();

  if (!settings.publicEventPublishingEnabled) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h3 className="text-xl font-semibold text-gray-900">
          Event listings are temporarily unavailable
        </h3>
        <p className="mt-2 text-gray-600">
          Please check back later for upcoming events.
        </p>
      </div>
    );
  }

  const all = await db.orm.public.Event.all();

  const events = all
    .filter((event) => event.status === "PUBLISHED")
    .sort(
      (a, b) =>
        new Date(a.startDate).getTime() -
        new Date(b.startDate).getTime()
    );

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h3 className="text-xl font-semibold text-gray-900">
          No upcoming events
        </h3>
        <p className="mt-2 text-gray-600">
          Check back later for announcements about upcoming events.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <article
          key={event.id}
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="p-6">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {event.category}
            </span>

            <h3 className="mt-4 text-xl font-bold text-gray-900 dark:text-blue-300">
              {event.title}
            </h3>

            <p className="mt-3 whitespace-pre-wrap text-gray-600 dark:text-blue-200">
              {event.description.length > 180
                ? `${event.description.slice(0, 180)}...`
                : event.description}
            </p>

            <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-600 dark:border-slate-700 dark:text-blue-200">
              <p>
                <strong className="text-gray-900 dark:text-blue-300">Venue:</strong>{" "}
                {event.venue}
              </p>

              <p>
                <strong className="text-gray-900 dark:text-blue-300">Starts:</strong>{" "}
                {new Date(event.startDate).toLocaleString()}
              </p>
            </div>

            <Link
              href={`${basePath}/${event.id}`}
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              View Event & Tickets â†’
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function EventsPage({ basePath = "/events" }: { basePath?: string }) {
  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
            Campus Activities
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Events
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-blue-100">
            Stay informed about upcoming campus programmes, student activities,
            academic events and important gatherings.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900">
              Upcoming Events
            </h2>

            <p className="mt-2 text-gray-600">
              Explore published events and stay connected with campus activities.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
                Loading events...
              </div>
            }
          >
            <PublishedEvents basePath={basePath} />
          </Suspense>
        </div>
      </section>

      <section className="bg-white px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-2xl font-bold text-gray-900">
            Event Participation
          </h2>

          <p className="mt-3 max-w-3xl leading-7 text-gray-600">
            View event details, ticket categories and registration information
            before attending.
          </p>
        </div>
      </section>
    </main>
  );
}



