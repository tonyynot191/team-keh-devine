import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/src/prisma/db";

async function PublishedAnnouncements() {
  await connection();

  const all = await db.orm.public.Announcement.all();

  const announcements = all
    .filter((announcement) => announcement.status === "PUBLISHED")
    .sort(
      (a, b) =>
        new Date(b.publishedAt ?? b.createdAt).getTime() -
        new Date(a.publishedAt ?? a.createdAt).getTime()
    );

  if (announcements.length === 0) {
    return (
      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 text-center sm:p-8">
        <h3 className="break-words text-xl font-semibold text-gray-900">
          No announcements yet
        </h3>

        <p className="mt-2 break-words text-gray-600">
          New announcements will appear here when they are published.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">
      {announcements.map((announcement) => (
        <article
          key={announcement.id}
          className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <span className="inline-flex max-w-full break-words rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {announcement.category}
            </span>

            <time className="max-w-full break-words text-xs text-gray-500 sm:text-sm">
              {new Date(
                announcement.publishedAt ?? announcement.createdAt
              ).toLocaleDateString()}
            </time>
          </div>

          <h3 className="mt-4 min-w-0 break-words text-lg font-bold text-gray-900 sm:text-xl [overflow-wrap:anywhere]">
            {announcement.title}
          </h3>

          <p className="mt-3 min-w-0 break-words text-sm leading-7 text-gray-600 sm:text-base [overflow-wrap:anywhere]">
            {announcement.summary}
          </p>

          <details className="mt-5 min-w-0 max-w-full">
            <summary className="cursor-pointer break-words text-sm font-semibold text-blue-700 hover:text-blue-900 sm:text-base">
              Read full announcement
            </summary>

            <div className="mt-4 min-w-0 max-w-full overflow-hidden whitespace-pre-wrap break-words border-t border-gray-100 pt-4 text-sm leading-7 text-gray-700 sm:text-base [overflow-wrap:anywhere]">
              {announcement.content}
            </div>
          </details>
        </article>
      ))}
    </div>
  );
}

export default function AnnouncementsPage() {
  return (
    <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-gray-50">
      <section className="bg-gradient-to-r from-blue-950 to-blue-800 px-4 py-12 text-white sm:px-6 sm:py-20">
        <div className="mx-auto w-full max-w-7xl min-w-0">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
            Official Information
          </p>

          <h1 className="break-words text-3xl font-bold sm:text-4xl md:text-5xl">
            Announcements
          </h1>

          <p className="mt-5 max-w-2xl break-words text-base leading-8 text-blue-100 sm:text-lg [overflow-wrap:anywhere]">
            Get the latest news, important notices, academic updates and
            information relevant to the university community.
          </p>
        </div>
      </section>

      <section className="w-full min-w-0 px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto w-full max-w-7xl min-w-0">
          <div className="mb-8 min-w-0 sm:mb-10">
            <h2 className="break-words text-xl font-bold text-gray-900 sm:text-2xl">
              Latest Announcements
            </h2>

            <p className="mt-2 break-words text-sm text-gray-600 sm:text-base">
              Important information and updates published by the platform
              administrators.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 text-center text-gray-600 sm:p-8">
                Loading announcements...
              </div>
            }
          >
            <PublishedAnnouncements />
          </Suspense>
        </div>
      </section>

      <section className="w-full min-w-0 overflow-hidden bg-white px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto w-full max-w-7xl min-w-0">
          <h2 className="break-words text-xl font-bold text-gray-900 sm:text-2xl">
            Official Information Notice
          </h2>

          <p className="mt-3 max-w-3xl break-words text-sm leading-7 text-gray-600 sm:text-base [overflow-wrap:anywhere]">
            Always verify important academic, administrative and university
            information through the appropriate official university channels.
          </p>
        </div>
      </section>
    </main>
  );
}