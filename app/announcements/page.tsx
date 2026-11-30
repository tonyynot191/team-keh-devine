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
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h3 className="text-xl font-semibold text-gray-900">
          No announcements yet
        </h3>

        <p className="mt-2 text-gray-600">
          New announcements will appear here when they are published.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {announcements.map((announcement) => (
        <article
          key={announcement.id}
          className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {announcement.category}
            </span>

            <time className="text-sm text-gray-500">
              {new Date(
                announcement.publishedAt ?? announcement.createdAt
              ).toLocaleDateString()}
            </time>
          </div>

          <h3 className="mt-4 text-xl font-bold text-gray-900">
            {announcement.title}
          </h3>

          <p className="mt-3 leading-7 text-gray-600">
            {announcement.summary}
          </p>

          <details className="mt-5">
            <summary className="cursor-pointer font-semibold text-blue-700 hover:text-blue-900">
              Read full announcement
            </summary>

            <div className="mt-4 whitespace-pre-wrap border-t border-gray-100 pt-4 leading-7 text-gray-700">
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
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
            Official Information
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Announcements
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-blue-100">
            Get the latest news, important notices, academic updates and
            information relevant to the university community.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900">
              Latest Announcements
            </h2>

            <p className="mt-2 text-gray-600">
              Important information and updates published by the platform
              administrators.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
                Loading announcements...
              </div>
            }
          >
            <PublishedAnnouncements />
          </Suspense>
        </div>
      </section>

      <section className="bg-white px-6 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-2xl font-bold text-gray-900">
            Official Information Notice
          </h2>

          <p className="mt-3 max-w-3xl leading-7 text-gray-600">
            Always verify important academic, administrative and university
            information through the appropriate official university channels.
          </p>
        </div>
      </section>
    </main>
  );
}