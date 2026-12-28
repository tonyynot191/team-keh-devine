import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/src/prisma/db";
import { requireRole } from "@/lib/auth/permissions";
import { connection } from "next/server";


function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-900">
        {value.toLocaleString()}
      </p>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </section>
  );
}

async function AdminContent() {
  await connection();

  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  const [users, websites] = await Promise.all([
    db.orm.public.User.all(),
    db.orm.public.Website.all(),
  ]);

  const activeUsers = users.filter((user) => user.isActive).length;
  const inactiveUsers = users.length - activeUsers;
  const draftWebsites = websites.filter(
    (website) => website.status === "DRAFT"
  ).length;
  const archivedWebsites = websites.filter(
    (website) => website.status === "ARCHIVED"
  ).length;

  const recentWebsites = [...websites]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 6);

  const userNames = new Map(
    users.map((user) => [
      user.id,
      user.name || user.email,
    ])
  );

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Team Keh & Devine
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Administration
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Platform overview and management centre
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:items-center">
            <Link
              href="/admin/cbt"
              className="flex min-h-11 min-w-0 items-center justify-center rounded-xl bg-indigo-600 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700 sm:px-4"
            >
              CBT Management
            </Link>
            <Link
              href="/admin/academics"
              className="flex min-h-11 min-w-0 items-center justify-center rounded-xl bg-blue-700 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-blue-800 sm:px-4"
            >
              Academic Management
            </Link>
            <Link
              href="/dashboard"
              className="flex min-h-11 min-w-0 items-center justify-center rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:px-4"
            >
              User Dashboard
            </Link>
            <form action="/api/auth/logout" method="POST" className="w-full sm:w-auto">
              <button
                type="submit"
                className="min-h-11 w-full rounded-xl bg-red-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-700 sm:w-auto sm:px-4"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Platform Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Live statistics from the platform database.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Total Users"
              value={users.length}
              description="All registered accounts"
            />
            <StatCard
              label="Active Users"
              value={activeUsers}
              description="Accounts currently enabled"
            />
            <StatCard
              label="Inactive Users"
              value={inactiveUsers}
              description="Accounts currently disabled"
            />
            <StatCard
              label="Total Websites"
              value={websites.length}
              description="All website projects"
            />
            <StatCard
              label="Draft Websites"
              value={draftWebsites}
              description="Projects still in draft"
            />
            <StatCard
              label="Archived Websites"
              value={archivedWebsites}
              description="Projects archived by their owners"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Website Projects
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                The latest projects created on the platform.
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
              {websites.length} total
            </span>
          </div>

          {recentWebsites.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              No website projects have been created yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">Website</th>
                    <th className="px-3 py-3">Owner</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentWebsites.map((website) => (
                    <tr
                      key={website.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-3 py-4 font-semibold text-slate-900">
                        {website.name}
                      </td>
                      <td className="px-3 py-4 text-slate-600">
                        {userNames.get(website.ownerId) || "Unknown"}
                      </td>
                      <td className="px-3 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {website.status}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-slate-500">
                        {new Date(website.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            Management Modules
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["User Management", "Manage accounts, roles and access."],
              ["Website Management", "Review and manage website projects."],
              ["Content Management", "Manage announcements, events and pages."],
              ["Accommodation Management", "Create and manage student accommodation listings."],
              ["Business Ads Management", "Create, approve and publish business advertisements."],
              ["Attendee Management", "Review registrations and verify event tickets."],
              ["Platform Settings", "Configure platform-wide settings."],
              ["Activity Logs", "Review important administrative activity."],
            ].map(([title, description]) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <h3 className="font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">{description}</p>
                {title === "User Management" ? (
  <Link
    href="/admin/users"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open User Management
  </Link>
) : title === "Website Management" ? (
  <Link
    href="/admin/websites"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Website Management
  </Link>
) : title === "Content Management" ? (
  <Link
    href="/admin/content"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Content Management
  </Link>
) : title === "Accommodation Management" ? (
  <Link
    href="/admin/accommodation"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Accommodation Management
  </Link>
  ) : title === "Business Ads Management" ? (
  <Link
    href="/admin/business-ads"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Business Ads Management
  </Link>
) : title === "Attendee Management" ? (
  <Link
    href="/admin/attendees"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Attendee Management
  </Link>
) : title === "Platform Settings" ? (
  <Link
    href="/admin/settings"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Platform Settings
  </Link>
) : title === "Activity Logs" ? (
  <Link
    href="/admin/activity-logs"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Activity Logs
  </Link>
) : (
  <p className="mt-4 text-xs font-semibold text-blue-700">
    Planned module
  </p>
)}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={<WebsiteLoadingSkeleton />}
    >
      <AdminContent />
    </Suspense>
  );
}



