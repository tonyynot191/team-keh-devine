"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Website = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  ownerId: number;
  owner: {
    name: string | null;
    email: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

type FilterStatus = "ALL" | "DRAFT" | "ARCHIVED";

export default function WebsitesClient() {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const loadWebsites = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/websites", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load website projects.");
      }

      setWebsites(data.websites);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load website projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWebsites();
  }, [loadWebsites]);

  const filteredWebsites = useMemo(() => {
    const term = search.trim().toLowerCase();

    return websites.filter((website) => {
      const ownerName = website.owner?.name || "";
      const ownerEmail = website.owner?.email || "";

      const matchesSearch =
        !term ||
        website.name.toLowerCase().includes(term) ||
        website.slug.toLowerCase().includes(term) ||
        ownerName.toLowerCase().includes(term) ||
        ownerEmail.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" || website.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [websites, search, statusFilter]);

  const draftCount = websites.filter(
    (website) => website.status === "DRAFT"
  ).length;

  const archivedCount = websites.filter(
    (website) => website.status === "ARCHIVED"
  ).length;

  function startEditing(website: Website) {
    setEditingId(website.id);
    setEditName(website.name);
    setEditDescription(website.description || "");
    setError("");
    setMessage("");
  }

  async function saveWebsite(id: number) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/websites/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          description: editDescription,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save website changes.");
      }

      setEditingId(null);
      setMessage("Website details updated successfully.");
      await loadWebsites();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save website changes."
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(website: Website) {
    const nextStatus =
      website.status === "ARCHIVED" ? "DRAFT" : "ARCHIVED";

    const confirmed = window.confirm(
      nextStatus === "ARCHIVED"
        ? `Archive "${website.name}"? This will change its project status to ARCHIVED.`
        : `Restore "${website.name}" to DRAFT status?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/websites/${website.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to change website status.");
      }

      setMessage(
        nextStatus === "ARCHIVED"
          ? "Website project archived."
          : "Website project restored to draft."
      );

      await loadWebsites();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to change website status."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <Link
              href="/admin"
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              ← Back to Administration
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Website Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review and manage website projects across the platform.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadWebsites()}
            disabled={loading || saving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh Projects
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-medium text-slate-500">Total Projects</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {websites.length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-medium text-slate-500">Draft Projects</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {draftCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-medium text-slate-500">Archived Projects</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {archivedCount}
            </p>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 md:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search website, slug or owner..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as FilterStatus)
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">All Website Projects</h2>
            <p className="text-xs text-slate-500">
              Showing {filteredWebsites.length} of {websites.length} projects
            </p>
          </div>

          {loading ? (
            <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">
              Loading website projects...
            </p>
          ) : filteredWebsites.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">
              No website projects match your search.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">Website</th>
                    <th className="px-3 py-3">Owner</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Created</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWebsites.map((website) => (
                    <tr
                      key={website.id}
                      className="border-b border-slate-100 align-top last:border-0"
                    >
                      <td className="px-3 py-4">
                        {editingId === website.id ? (
                          <div className="min-w-52 space-y-2">
                            <input
                              value={editName}
                              onChange={(event) =>
                                setEditName(event.target.value)
                              }
                              maxLength={100}
                              placeholder="Website name"
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                            <textarea
                              value={editDescription}
                              onChange={(event) =>
                                setEditDescription(event.target.value)
                              }
                              maxLength={1000}
                              rows={3}
                              placeholder="Website description"
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-slate-900">
                              {website.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              /{website.slug}
                            </p>
                            {website.description && (
                              <p className="mt-2 max-w-xs text-xs text-slate-500">
                                {website.description}
                              </p>
                            )}
                          </>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-medium text-slate-800">
                          {website.owner?.name || "Unnamed user"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {website.owner?.email || "Owner unavailable"}
                        </p>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            website.status === "ARCHIVED"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {website.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-4 text-slate-500">
                        {new Date(website.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-3 py-4">
                        <div className="flex flex-wrap gap-2">
                          {editingId === website.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void saveWebsite(website.id)}
                                disabled={saving}
                                className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                              >
                                {saving ? "Saving..." : "Save"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                disabled={saving}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditing(website)}
                                disabled={saving}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void changeStatus(website)}
                                disabled={saving}
                                className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                                  website.status === "ARCHIVED"
                                    ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                                    : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                }`}
                              >
                                {website.status === "ARCHIVED"
                                  ? "Restore"
                                  : "Archive"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
