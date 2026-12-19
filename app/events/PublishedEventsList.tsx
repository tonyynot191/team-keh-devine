import Link from "next/link";

type EventItem = {
  id: string | number;
  category: string;
  title: string;
  description: string;
  venue: string;
  startDate: Date | string;
  priceLabel?: string | null;
};

export default function PublishedEventsList({
  events,
  basePath,
}: {
  events: EventItem[];
  basePath: string;
}) {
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
  <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {event.category}
            </span>
            {event.priceLabel && (
              <span className="inline-flex rounded-full bg-green-50 px-3 py-1 text-sm font-bold text-green-800">
                {event.priceLabel}
              </span>
            )}
          </div>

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
              View Event & Tickets
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
