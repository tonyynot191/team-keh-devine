"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

type AdStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "PUBLISHED"
  | "PAUSED"
  | "REJECTED";

type BusinessAd = {
  id: number;
  businessName: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  targetUrl: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  status: AdStatus;
  sortOrder: number;
  startsAt: string | Date | null;
  endsAt: string | Date | null;
  approvedAt: string | Date | null;
  publishedAt: string | Date | null;
  createdAt: string | Date;
};

type AdForm = {
  businessName: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  contactPhone: string;
  contactEmail: string;
  startsAt: string;
  endsAt: string;
  sortOrder: string;
};

const emptyForm: AdForm = {
  businessName: "",
  title: "",
  category: "",
  description: "",
  imageUrl: "",
  targetUrl: "",
  contactPhone: "",
  contactEmail: "",
  startsAt: "",
  endsAt: "",
  sortOrder: "0",
};

const statusStyles: Record<AdStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PENDING_APPROVAL: "bg-amber-100 text-amber-800",
  APPROVED: "bg-blue-100 text-blue-800",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  PAUSED: "bg-orange-100 text-orange-800",
  REJECTED: "bg-red-100 text-red-800",
};

function toLocalInput(value: string | Date | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return localDate.toISOString().slice(0, 16);
}

function formatDate(value: string | Date | null) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleString();
}

function getStatusLabel(status: AdStatus) {
  return status.replaceAll("_", " ");
}

export default function BusinessAdsAdminClient() {
  const [ads, setAds] = useState<BusinessAd[]>([]);
  const [form, setForm] = useState<AdForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAds = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/business-ads", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load advertisements.");
      }

      setAds(Array.isArray(data.ads) ? data.ads : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load advertisements."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAds();
  }, [loadAds]);

  function updateField<K extends keyof AdForm>(key: K, value: AdForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function editAd(ad: BusinessAd) {
    setEditingId(ad.id);
    setForm({
      businessName: ad.businessName,
      title: ad.title,
      category: ad.category,
      description: ad.description,
      imageUrl: ad.imageUrl,
      targetUrl: ad.targetUrl || "",
      contactPhone: ad.contactPhone || "",
      contactEmail: ad.contactEmail || "",
      startsAt: toLocalInput(ad.startsAt),
      endsAt: toLocalInput(ad.endsAt),
      sortOrder: String(ad.sortOrder ?? 0),
    });

    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      ...form,
      sortOrder: Number(form.sortOrder || 0),
      startsAt: form.startsAt
        ? new Date(form.startsAt).toISOString()
        : null,
      endsAt: form.endsAt
        ? new Date(form.endsAt).toISOString()
        : null,
      targetUrl: form.targetUrl.trim() || null,
      contactPhone: form.contactPhone.trim() || null,
      contactEmail: form.contactEmail.trim() || null,
      ...(editingId === null ? { status: "DRAFT" } : {}),
    };

    try {
      const response = await fetch(
        editingId === null
          ? "/api/admin/business-ads"
          : `/api/admin/business-ads/${editingId}`,
        {
          method: editingId === null ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to save advertisement.");
      }

      setMessage(
        editingId === null
          ? "Advertisement saved as a draft."
          : "Advertisement updated successfully."
      );
      resetForm();
      await loadAds();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save advertisement."
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(ad: BusinessAd, status: AdStatus) {
    const actionLabels: Record<AdStatus, string> = {
      DRAFT: "return this advertisement to draft",
      PENDING_APPROVAL: "submit this advertisement for approval",
      APPROVED: "approve this advertisement",
      PUBLISHED: ad.status === "PAUSED"
        ? "resume this advertisement"
        : "publish this advertisement",
      PAUSED: "pause this advertisement",
      REJECTED: "reject this advertisement",
    };

    if (!window.confirm(`Are you sure you want to ${actionLabels[status]}?`)) {
      return;
    }

    setBusyId(ad.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/business-ads/${ad.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to update advertisement status.");
      }

      setMessage(`Advertisement status changed to ${getStatusLabel(status)}.`);
      await loadAds();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update advertisement."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAd(ad: BusinessAd) {
    if (
      !window.confirm(
        `Permanently delete the advertisement for "${ad.businessName}"?`
      )
    ) {
      return;
    }

    setBusyId(ad.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/business-ads/${ad.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to delete advertisement.");
      }

      if (editingId === ad.id) resetForm();
      setMessage("Advertisement deleted.");
      await loadAds();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete advertisement."
      );
    } finally {
      setBusyId(null);
    }
  }

  const totalAds = ads.length;
  const pendingAds = ads.filter(
    (ad) => ad.status === "PENDING_APPROVAL"
  ).length;
  const publishedAds = ads.filter(
    (ad) => ad.status === "PUBLISHED"
  ).length;
  const draftAds = ads.filter((ad) => ad.status === "DRAFT").length;

  return (
    <main className="min-h-screen w-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            ← Back to Admin
          </Link>
          <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Business Ads Management
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Create, review, approve and manage advertisements displayed to
            students.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setError("");
            setMessage("");
          }}
          className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-700"
        >
          + New Advertisement
        </button>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Ads", value: totalAds },
          { label: "Pending Approval", value: pendingAds },
          { label: "Published", value: publishedAds },
          { label: "Drafts", value: draftAds },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {item.label}
            </p>
            <p className="mt-2 text-3xl font-black text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {(error || message) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {error || message}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <h2 className="text-xl font-black text-slate-900">
            {editingId === null ? "Create Advertisement" : "Edit Advertisement"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            New advertisements are saved as drafts. Submit them for approval
            before publishing.
          </p>
        </div>

        <form onSubmit={submitForm} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Business name *
              </span>
              <input
                required
                value={form.businessName}
                onChange={(e) => updateField("businessName", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Business name"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Advertisement title *
              </span>
              <input
                required
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Short promotional headline"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Category *
              </span>
              <input
                required
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="e.g. Food, Fashion, Technology"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Image URL *
              </span>
              <input
                required
                type="url"
                value={form.imageUrl}
                onChange={(e) => updateField("imageUrl", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="https://example.com/image.jpg"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-2 block text-sm font-bold text-slate-700">
              Description *
            </span>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              placeholder="Describe the business and its advertisement..."
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Destination link
              </span>
              <input
                type="url"
                value={form.targetUrl}
                onChange={(e) => updateField("targetUrl", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="https://example.com"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Contact phone
              </span>
              <input
                value={form.contactPhone}
                onChange={(e) => updateField("contactPhone", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Business contact number"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Contact email
              </span>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => updateField("contactEmail", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="business@example.com"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Display order
              </span>
              <input
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => updateField("sortOrder", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                Start date (optional)
              </span>
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => updateField("startsAt", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-slate-700">
                End date (optional)
              </span>
              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => updateField("endsAt", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {form.imageUrl && (
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Image preview
              </p>
              <img
                src={form.imageUrl}
                alt="Advertisement preview"
                className="max-h-48 w-full rounded-lg object-cover"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId === null
                  ? "Save as Draft"
                  : "Save Changes"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel Editing
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black text-slate-900">
            All Advertisements
          </h2>
          <button
            type="button"
            onClick={() => void loadAds()}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-white disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading advertisements...
          </div>
        ) : ads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h3 className="font-bold text-slate-800">
              No business advertisements yet
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Create an advertisement above to get started.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {ads.map((ad) => (
              <article
                key={ad.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="grid sm:grid-cols-[150px_1fr]">
                  <div className="h-40 bg-slate-100 sm:h-full">
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wide ${statusStyles[ad.status]}`}
                      >
                        {getStatusLabel(ad.status)}
                      </span>
                      <span className="text-xs text-slate-400">
                        Order: {ad.sortOrder}
                      </span>
                    </div>

                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-blue-700">
                      {ad.businessName} · {ad.category}
                    </p>
                    <h3 className="mt-1 text-lg font-black text-slate-900">
                      {ad.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                      {ad.description}
                    </p>

                    <div className="mt-3 space-y-1 text-xs text-slate-500">
                      <p>Starts: {formatDate(ad.startsAt)}</p>
                      <p>Ends: {formatDate(ad.endsAt)}</p>
                      {ad.contactPhone && <p>Phone: {ad.contactPhone}</p>}
                      {ad.contactEmail && <p>Email: {ad.contactEmail}</p>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4">
                  <button
                    type="button"
                    onClick={() => editAd(ad)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  {ad.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={busyId === ad.id}
                      onClick={() => void changeStatus(ad, "PENDING_APPROVAL")}
                      className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Submit for Approval
                    </button>
                  )}

                  {ad.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void changeStatus(ad, "APPROVED")}
                        className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void changeStatus(ad, "REJECTED")}
                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {ad.status === "APPROVED" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void changeStatus(ad, "PUBLISHED")}
                        className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ad.id}
                        onClick={() => void changeStatus(ad, "REJECTED")}
                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {ad.status === "PUBLISHED" && (
                    <button
                      type="button"
                      disabled={busyId === ad.id}
                      onClick={() => void changeStatus(ad, "PAUSED")}
                      className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                    >
                      Pause
                    </button>
                  )}

                  {ad.status === "PAUSED" && (
                    <button
                      type="button"
                      disabled={busyId === ad.id}
                      onClick={() => void changeStatus(ad, "PUBLISHED")}
                      className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Resume Publishing
                    </button>
                  )}

                  {ad.status === "REJECTED" && (
                    <button
                      type="button"
                      disabled={busyId === ad.id}
                      onClick={() => void changeStatus(ad, "DRAFT")}
                      className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      Return to Draft
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === ad.id}
                    onClick={() => void deleteAd(ad)}
                    className="ml-auto rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {busyId === ad.id ? "Working..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
          </div>
    </main>
  );
}

