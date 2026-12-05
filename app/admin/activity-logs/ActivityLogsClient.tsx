"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Activity = {
  id: number;
  action: string;
  entityType: string;
  entityId: number | null;
  description: string;
  metadata: string | null;
  platform: string;
  userId: number | null;
  userName: string;
  userEmail: string;
  createdAt: string;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export default function ActivityLogsClient() {
  const [logs, setLogs] = useState<Activity[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 25,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "25",
        platform,
        search,
      });

      const response = await fetch(
        `/api/admin/activity-logs?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load activity logs.");
      }

      setLogs(data.logs);
      setPagination(data.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load activity logs."
      );
    } finally {
      setLoading(false);
    }
  }, [platform, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs(1);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown date";

    return date.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/admin"
              className="text-sm font-medium text-blue-700 hover:underline"
            >
              ← Admin dashboard
            </Link>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Activity Logs
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review administrative activity across the website and mobile app.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadLogs(1)}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Matching activities</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {pagination.total.toLocaleString("en-NG")}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Current page</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {pagination.page} / {pagination.totalPages}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">Platform filter</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {platform === "ALL" ? "All platforms" : platform === "APP" ? "Mobile app" : "Website"}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_220px]">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search actions, descriptions or administrators..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={platform}
              onChange={(event) => setPlatform(event.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
            >
              <option value="ALL">All platforms</option>
              <option value="WEB">Website</option>
              <option value="APP">Mobile app</option>
            </select>
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="font-semibold text-slate-900">
              Recorded activities
            </h2>
            <span className="text-xs text-slate-500">
              Newest first
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading activity logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-semibold text-slate-800">
                No activity found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Activities will appear here when supported actions are recorded.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((log) => (
                <article key={log.id} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">
                        {log.action.replaceAll("_", " ")}
                      </span>

                      <span className={`rounded-md px-2 py-1 text-xs font-semibold ${
                        log.platform === "APP"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {log.platform === "APP" ? "Mobile app" : "Website"}
                      </span>
                    </div>

                    <time className="text-xs text-slate-500">
                      {formatDate(log.createdAt)}
                    </time>
                  </div>

                  <p className="text-sm font-medium text-slate-900">
                    {log.description}
                  </p>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>By: {log.userName}</span>
                    {log.userEmail && <span>{log.userEmail}</span>}
                    <span>Record: {log.entityType}</span>
                    {log.entityId !== null && <span>ID: {log.entityId}</span>}
                  </div>

                  {log.metadata && (
                    <details className="pt-1">
                      <summary className="w-fit cursor-pointer text-xs font-medium text-blue-700 hover:underline">
                        View additional details
                      </summary>
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                        {(() => {
                          try {
                            return JSON.stringify(JSON.parse(log.metadata), null, 2);
                          } catch {
                            return log.metadata;
                          }
                        })()}
                      </pre>
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
            <p className="text-xs text-slate-500">
              {pagination.total === 0
                ? "No records"
                : `Showing ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(
                    pagination.page * pagination.pageSize,
                    pagination.total
                  )} of ${pagination.total}`}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || pagination.page <= 1}
                onClick={() => void loadLogs(pagination.page - 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={loading || pagination.page >= pagination.totalPages}
                onClick={() => void loadLogs(pagination.page + 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
