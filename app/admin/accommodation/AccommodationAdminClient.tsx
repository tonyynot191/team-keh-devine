"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Accommodation = {
  id: number;
  title: string;
  slug: string;
  type: string;
  location: string;
  address: string | null;
  description: string;
  facilities: string | null;
  photoUrls: string | null;
  rentAmountKobo: number | null;
  paymentPeriod: string | null;
  availabilityStatus: string;
  status: string;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  createdAt: string | Date;
};

type FormValues = {
  title: string;
  slug: string;
  type: string;
  location: string;
  address: string;
  description: string;
  facilities: string;
  photoUrls: string;
  rentAmountNaira: string;
  paymentPeriod: string;
  availabilityStatus: string;
  status: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
};

const emptyForm: FormValues = {
  title: "",
  slug: "",
  type: "Hostel",
  location: "",
  address: "",
  description: "",
  facilities: "",
  photoUrls: "",
  rentAmountNaira: "",
  paymentPeriod: "Per session",
  availabilityStatus: "AVAILABLE",
  status: "DRAFT",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
};

function photosFor(item: Accommodation): string[] {
  try {
    const value = JSON.parse(item.photoUrls || "[]");
    return Array.isArray(value)
      ? value.filter((photo): photo is string => typeof photo === "string")
      : [];
  } catch {
    return [];
  }
}

function formatRent(amount: number | null, period: string | null) {
  if (amount === null) return "Price not provided";

  return `₦${(amount / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}${period ? ` / ${period.toLowerCase()}` : ""}`;
}

export default function AccommodationAdminClient() {
  const [items, setItems] = useState<Accommodation[]>([]);
  const [form, setForm] = useState<FormValues>({ ...emptyForm });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/accommodation", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load accommodation listings.");
      }

      setItems(data.accommodations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load listings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormOpen(true);
    setError("");
    setMessage("");
  }

  function openEditForm(item: Accommodation) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      slug: item.slug,
      type: item.type,
      location: item.location,
      address: item.address || "",
      description: item.description,
      facilities: item.facilities || "",
      photoUrls: photosFor(item).join("\n"),
      rentAmountNaira:
        item.rentAmountKobo === null
          ? ""
          : String(item.rentAmountKobo / 100),
      paymentPeriod: item.paymentPeriod || "",
      availabilityStatus: item.availabilityStatus,
      status: item.status,
      contactName: item.contactName || "",
      contactPhone: item.contactPhone || "",
      contactEmail: item.contactEmail || "",
    });
    setFormOpen(true);
    setError("");
    setMessage("");
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const rent = form.rentAmountNaira.trim()
      ? Number(form.rentAmountNaira)
      : null;

    if (
      rent !== null &&
      (!Number.isFinite(rent) ||
        rent < 0 ||
        !Number.isSafeInteger(rent))
    ) {
      setError("Enter rent as a whole number of naira.");
      return;
    }

    const photoUrls = form.photoUrls
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);

    if (photoUrls.length > 20) {
      setError("You can add a maximum of 20 photo URLs.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...form,
        rentAmountNaira: rent,
        photoUrls,
      };

      const response = await fetch(
        editingId
          ? `/api/admin/accommodation/${editingId}`
          : "/api/admin/accommodation",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save listing.");
      }

      setFormOpen(false);
      setEditingId(null);
      setMessage(
        editingId
          ? "Accommodation listing updated."
          : "Accommodation listing created."
      );
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save listing.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(item: Accommodation) {
    const nextStatus =
      item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

    if (
      !window.confirm(
        nextStatus === "PUBLISHED"
          ? `Publish "${item.title}" so students can view it?`
          : `Unpublish "${item.title}"?`
      )
    ) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/accommodation/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to change listing status.");
      }

      setMessage(
        nextStatus === "PUBLISHED" ? "Listing published." : "Listing unpublished."
      );
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change status.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: Accommodation) {
    if (
      !window.confirm(
        `Permanently delete "${item.title}"? This cannot be undone.`
      )
    ) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/accommodation/${item.id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete listing.");
      }

      setMessage("Accommodation listing deleted.");
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete listing.");
    } finally {
      setSaving(false);
    }
  }

  async function changeAvailability(
    item: Accommodation,
    availabilityStatus: string
  ) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/accommodation/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availabilityStatus }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update availability.");
      }

      setMessage("Availability updated.");
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update availability.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <Link href="/admin" className="text-xs font-semibold text-blue-700 hover:underline">
              Back to Administration
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              Accommodation Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create and manage verified student accommodation listings.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewForm}
            className="rounded-xl bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900"
          >
            Add Accommodation
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total listings</p>
            <p className="mt-2 text-3xl font-bold">{items.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Published</p>
            <p className="mt-2 text-3xl font-bold">
              {items.filter((item) => item.status === "PUBLISHED").length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Drafts</p>
            <p className="mt-2 text-3xl font-bold">
              {items.filter((item) => item.status === "DRAFT").length}
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {message}
          </p>
        )}

        {formOpen && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit listing" : "Create accommodation listing"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Only publish after the property details have been verified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold"
              >
                Close
              </button>
            </div>

            <form onSubmit={submitForm} className="grid gap-5 md:grid-cols-2">
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Property title *
                <input required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                URL slug (optional)
                <input maxLength={150} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Generated from title if blank" className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Accommodation type *
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal">
                  <option>Hostel</option>
                  <option>Single Room</option>
                  <option>Self-contained</option>
                  <option>Shared Apartment</option>
                  <option>Flat</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Location / area *
                <input required maxLength={200} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700 md:col-span-2">
                Full address
                <input maxLength={500} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700 md:col-span-2">
                Description *
                <textarea required maxLength={10000} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700 md:col-span-2">
                Facilities (comma-separated)
                <textarea rows={2} maxLength={5000} value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} placeholder="Water, electricity, security..." className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Rent amount (₦)
                <input type="number" min="0" step="1" value={form.rentAmountNaira} onChange={(e) => setForm({ ...form, rentAmountNaira: e.target.value })} placeholder="Leave blank if not confirmed" className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Payment period
                <select value={form.paymentPeriod} onChange={(e) => setForm({ ...form, paymentPeriod: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal">
                  <option value="">Not specified</option>
                  <option>Per session</option>
                  <option>Per year</option>
                  <option>Per semester</option>
                  <option>Per month</option>
                  <option>One-time</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700 md:col-span-2">
                Photo URLs (one URL per line; maximum 20)
                <textarea rows={3} value={form.photoUrls} onChange={(e) => setForm({ ...form, photoUrls: e.target.value })} placeholder="https://..." className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Contact name
                <input maxLength={150} value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Contact phone
                <input maxLength={50} value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Contact email
                <input type="email" maxLength={254} value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 font-normal" />
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Availability
                <select value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal">
                  <option value="AVAILABLE">Available</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                  <option value="RENTED">Rented</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Publication status
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal">
                  <option value="DRAFT">Save as draft</option>
                  <option value="PUBLISHED">Publish listing</option>
                </select>
              </label>

              <div className="flex flex-wrap gap-3 md:col-span-2">
                <button disabled={saving} className="rounded-xl bg-blue-800 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Listing"}
                </button>
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700">
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">All accommodation listings</h2>
          <p className="mt-1 text-sm text-slate-500">
            Drafts are visible only to administrators. Published listings appear on the website and app.
          </p>

          {loading ? (
            <p className="py-10 text-sm text-slate-500">Loading listings...</p>
          ) : items.length === 0 ? (
            <div className="mt-5 rounded-xl bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-800">No accommodation listings yet</p>
              <p className="mt-2 text-sm text-slate-500">
                Add a verified property to begin.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {items.map((item) => {
                const photos = photosFor(item);

                return (
                  <article key={item.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {photos[0] && (
                        <img src={photos[0]} alt={item.title} className="h-36 w-full rounded-lg object-cover sm:w-48" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">{item.title}</h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "PUBLISHED" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                            {item.status}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            {item.availabilityStatus}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{item.type} · {item.location}</p>
                        <p className="mt-2 text-sm font-semibold text-blue-900">
                          {formatRent(item.rentAmountKobo, item.paymentPeriod)}
                        </p>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-500">{item.description}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button disabled={saving} onClick={() => openEditForm(item)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">
                        Edit
                      </button>
                      <button disabled={saving} onClick={() => changeStatus(item)} className="rounded-lg bg-blue-800 px-3 py-2 text-xs font-semibold text-white">
                        {item.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      </button>
                      <select
                        aria-label={`Availability for ${item.title}`}
                        disabled={saving}
                        value={item.availabilityStatus}
                        onChange={(e) => changeAvailability(item, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="AVAILABLE">Available</option>
                        <option value="UNAVAILABLE">Unavailable</option>
                        <option value="RENTED">Rented</option>
                      </select>
                      <button disabled={saving} onClick={() => deleteItem(item)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}