
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Announcement = {
  id: number;
  title: string;
  summary: string;
  content: string;
  category: string;
  status: string;
  publishedAt: string | null;
  createdAt: string;
};

type EventItem = {
  id: number;
  title: string;
  description: string;
  category: string;
  venue: string;
  startDate: string;
  endDate: string | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
};

type MediaAsset = {
  id: number;
  type: string;
  url: string;
  provider: string;
  altText: string | null;
  caption: string | null;
  sortOrder: number;
  isFeatured: boolean;
  announcementId: number | null;
  eventId: number | null;
};

type TicketType = {
  id: number;
  eventId: number;
  name: string;
  description: string | null;
  priceKobo: number;
  currency: string;
  quantity: number;
  salesStart: string | null;
  salesEnd: string | null;
  isActive: boolean;
};

type TicketFormValues = {
  name: string;
  description: string;
  priceNaira: string;
  quantity: string;
  salesStart: string;
  salesEnd: string;
  isActive: boolean;
};

type Tab = "announcements" | "events";
type FormValues = Record<string, string>;

type MediaFormValues = {
  type: "IMAGE" | "VIDEO";
  url: string;
  altText: string;
  caption: string;
  sortOrder: string;
  isFeatured: boolean;
};

const announcementFields = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "summary", label: "Summary", type: "textarea", required: true },
  { name: "content", label: "Full Content", type: "textarea", required: true },
  { name: "category", label: "Category", type: "text", required: true },
];

const eventFields = [
  { name: "title", label: "Event Title", type: "text", required: true },
  { name: "description", label: "Description", type: "textarea", required: true },
  { name: "category", label: "Category", type: "text", required: true },
  { name: "venue", label: "Venue", type: "text", required: true },
  { name: "startDate", label: "Start Date and Time", type: "datetime-local", required: true },
  { name: "endDate", label: "End Date and Time (Optional)", type: "datetime-local", required: false },
];

const emptyTicketForm: TicketFormValues = {
  name: "",
  description: "",
  priceNaira: "0",
  quantity: "100",
  salesStart: "",
  salesEnd: "",
  isActive: true,
};

const emptyMediaForm: MediaFormValues = {
  type: "IMAGE",
  url: "",
  altText: "",
  caption: "",
  sortOrder: "0",
  isFeatured: false,
};

function localDateValue(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function ContentClient() {
  const [tab, setTab] = useState<Tab>("announcements");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormValues>({});

  const [mediaOwnerId, setMediaOwnerId] = useState<number | null>(null);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaForm, setMediaForm] = useState<MediaFormValues>({
    ...emptyMediaForm,
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
const [uploadingFiles, setUploadingFiles] = useState(false);

const selectedFilePreviews = useMemo(
  () =>
    selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    })),
  [selectedFiles]
);

useEffect(() => {
  return () => {
    selectedFilePreviews.forEach((item) => URL.revokeObjectURL(item.url));
  };
}, [selectedFilePreviews]);

  const [ticketOwnerId, setTicketOwnerId] = useState<number | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketFormOpen, setTicketFormOpen] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState<number | null>(null);
  const [ticketForm, setTicketForm] = useState<TicketFormValues>({
    ...emptyTicketForm,
  });

  const fields = tab === "announcements" ? announcementFields : eventFields;
  const endpoint = `/api/admin/${tab}`;

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [announcementResponse, eventResponse] = await Promise.all([
        fetch("/api/admin/announcements", { cache: "no-store" }),
        fetch("/api/admin/events", { cache: "no-store" }),
      ]);

      const [announcementData, eventData] = await Promise.all([
        announcementResponse.json(),
        eventResponse.json(),
      ]);

      if (!announcementResponse.ok || !announcementData.success) {
        throw new Error(
          announcementData.message || "Unable to load announcements."
        );
      }

      if (!eventResponse.ok || !eventData.success) {
        throw new Error(eventData.message || "Unable to load events.");
      }

      setAnnouncements(announcementData.announcements);
      setEvents(eventData.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const items = tab === "announcements" ? announcements : events;

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        !term ||
        item.title.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term);

      const matchesStatus = filter === "ALL" || item.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [items, search, filter]);

  const publishedCount = items.filter(
    (item) => item.status === "PUBLISHED"
  ).length;

  const draftCount = items.filter(
    (item) => item.status === "DRAFT"
  ).length;

  function openCreateForm() {
    const initial: FormValues = { status: "DRAFT" };

    for (const field of fields) initial[field.name] = "";

    setForm(initial);
    setEditingId(null);
    setFormOpen(true);
    setError("");
    setMessage("");
    setMediaOwnerId(null);
  }

  function openEditForm(item: Announcement | EventItem) {
    const values: FormValues = {};

    for (const field of fields) {
      const value = item[field.name as keyof typeof item];

      values[field.name] =
        field.type === "datetime-local"
          ? localDateValue(typeof value === "string" ? value : null)
          : typeof value === "string"
            ? value
            : "";
    }

    values.status = item.status;

    setForm(values);
    setEditingId(item.id);
    setFormOpen(true);
    setError("");
    setMessage("");
  }

  async function submitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload: FormValues = { ...form };

      if (tab === "events") {
        payload.startDate = new Date(form.startDate).toISOString();
        payload.endDate = form.endDate
          ? new Date(form.endDate).toISOString()
          : "";
      }

      const response = await fetch(
        editingId ? `${endpoint}/${editingId}` : endpoint,
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save content.");
      }

      setFormOpen(false);
      setEditingId(null);
      setMessage(
        editingId
          ? "Content updated successfully."
          : "Content created successfully."
      );

      await loadContent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save content.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(item: Announcement | EventItem) {
    const nextStatus =
      item.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

    const confirmed = window.confirm(
      nextStatus === "PUBLISHED"
        ? `Publish "${item.title}"? It will become visible on the public website.`
        : `Unpublish "${item.title}"? It will no longer appear on the public website.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${endpoint}/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to change publication status."
        );
      }

      setMessage(
        nextStatus === "PUBLISHED"
          ? "Content published successfully."
          : "Content unpublished successfully."
      );

      await loadContent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change status.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: Announcement | EventItem) {
    const confirmed = window.confirm(
      `Permanently delete "${item.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${endpoint}/${item.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete content.");
      }

      setMessage("Content deleted successfully.");

      if (mediaOwnerId === item.id) {
        setMediaOwnerId(null);
        setMedia([]);
      }

      await loadContent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete content.");
    } finally {
      setSaving(false);
    }
  }

  async function openMediaManager(item: Announcement | EventItem) {
    if (mediaOwnerId === item.id) {
      setMediaOwnerId(null);
      setMedia([]);
      return;
    }

    setMediaOwnerId(item.id);
    setMedia([]);
    setMediaForm({ ...emptyMediaForm });
    setError("");
    setMessage("");
    setMediaLoading(true);

    try {
      const parameter =
        tab === "announcements" ? "announcementId" : "eventId";

      const response = await fetch(
        `/api/admin/media?${parameter}=${item.id}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load media.");
      }

      setMedia(data.media || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load media.");
    } finally {
      setMediaLoading(false);
    }
  }

  async function addMedia(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!mediaOwnerId) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        type: mediaForm.type,
        url: mediaForm.url.trim(),
        altText: mediaForm.altText.trim() || null,
        caption: mediaForm.caption.trim() || null,
        sortOrder: Number(mediaForm.sortOrder),
        isFeatured: mediaForm.isFeatured,
        ...(tab === "announcements"
          ? { announcementId: mediaOwnerId }
          : { eventId: mediaOwnerId }),
      };

      const response = await fetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to add media.");
      }

      setMedia((current) => [...current, data.media]);
      setMediaForm({ ...emptyMediaForm });
      setMessage("Media added successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add media.");
    } finally {
      setSaving(false);
    }
  }
  
  async function uploadSelectedFiles() {
  if (!mediaOwnerId || selectedFiles.length === 0) return;

  setUploadingFiles(true);
  setError("");
  setMessage("");

  try {
    const formData = new FormData();

    selectedFiles.forEach((file) => {
      formData.append("files", file);
    });

    formData.append("sortOrder", String(media.length));
    formData.append("altText", mediaForm.altText.trim());
    formData.append("caption", mediaForm.caption.trim());
    formData.append("isFeatured", "false");

    if (tab === "announcements") {
      formData.append("announcementId", String(mediaOwnerId));
    } else {
      formData.append("eventId", String(mediaOwnerId));
    }

    const response = await fetch("/api/admin/media/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to upload files.");
    }

    setMedia((current) => [...current, ...(data.media || [])]);
    setSelectedFiles([]);
    setMessage(`${data.media.length} file(s) uploaded successfully.`);
  } catch (err) {
    setError(err instanceof Error ? err.message : "Upload failed.");
  } finally {
    setUploadingFiles(false);
  }
}

  async function deleteMedia(item: MediaAsset) {
    const confirmed = window.confirm(
      "Remove this media item from the content?"
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/media/${item.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to remove media.");
      }

      setMedia((current) =>
        current.filter((mediaItem) => mediaItem.id !== item.id)
      );

      setMessage("Media removed successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove media.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleFeatured(item: MediaAsset) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: !item.isFeatured }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update featured media.");
      }

      setMedia((current) =>
        current.map((mediaItem) =>
          mediaItem.id === item.id
            ? { ...mediaItem, isFeatured: !item.isFeatured }
            : mediaItem
        )
      );

      setMessage(
        item.isFeatured
          ? "Featured media setting removed."
          : "Media marked as featured."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update media."
      );
    } finally {
      setSaving(false);
    }
  }

  async function openTicketManager(item: EventItem) {
    if (ticketOwnerId === item.id) {
      setTicketOwnerId(null);
      setTicketTypes([]);
      setTicketFormOpen(false);
      return;
    }

    setTicketOwnerId(item.id);
    setTicketTypes([]);
    setTicketForm({ ...emptyTicketForm });
    setTicketFormOpen(false);
    setEditingTicketId(null);
    setError("");
    setMessage("");
    setTicketLoading(true);

    try {
      const response = await fetch(
        `/api/admin/events/${item.id}/ticket-types`,
        { cache: "no-store" }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load ticket types.");
      }

      setTicketTypes(data.ticketTypes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load ticket types.");
    } finally {
      setTicketLoading(false);
    }
  }

  function openTicketForm(ticket?: TicketType) {
    if (ticket) {
      setEditingTicketId(ticket.id);
      setTicketForm({
        name: ticket.name,
        description: ticket.description || "",
        priceNaira: (ticket.priceKobo / 100).toFixed(2),
        quantity: String(ticket.quantity),
        salesStart: localDateValue(ticket.salesStart),
        salesEnd: localDateValue(ticket.salesEnd),
        isActive: ticket.isActive,
      });
    } else {
      setEditingTicketId(null);
      setTicketForm({ ...emptyTicketForm });
    }

    setTicketFormOpen(true);
    setError("");
    setMessage("");
  }

  async function submitTicketForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!ticketOwnerId) return;

    const price = Number(ticketForm.priceNaira);
    const quantity = Number(ticketForm.quantity);

    if (!Number.isFinite(price) || price < 0 || !Number.isSafeInteger(Math.round(price * 100))) {
      setError("Enter a valid ticket price.");
      return;
    }

    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      setError("Enter a valid ticket quantity.");
      return;
    }

    if (ticketForm.salesStart && ticketForm.salesEnd &&
        new Date(ticketForm.salesEnd) < new Date(ticketForm.salesStart)) {
      setError("Sales closing date must be after the opening date.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        name: ticketForm.name.trim(),
        description: ticketForm.description.trim() || null,
        priceKobo: Math.round(price * 100),
        quantity,
        salesStart: ticketForm.salesStart
          ? new Date(ticketForm.salesStart).toISOString()
          : null,
        salesEnd: ticketForm.salesEnd
          ? new Date(ticketForm.salesEnd).toISOString()
          : null,
        isActive: ticketForm.isActive,
      };

      const url = editingTicketId
        ? `/api/admin/ticket-types/${editingTicketId}`
        : `/api/admin/events/${ticketOwnerId}/ticket-types`;

      const response = await fetch(url, {
        method: editingTicketId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save ticket type.");
      }

      setTicketFormOpen(false);
      setEditingTicketId(null);
      setMessage(editingTicketId
        ? "Ticket type updated successfully."
        : "Ticket type created successfully.");

      const refresh = await fetch(
        `/api/admin/events/${ticketOwnerId}/ticket-types`,
        { cache: "no-store" }
      );
      const refreshedData = await refresh.json();

      if (!refresh.ok) {
        throw new Error(refreshedData.error || "Ticket saved, but refresh failed.");
      }

      setTicketTypes(refreshedData.ticketTypes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save ticket type.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteTicketType(ticket: TicketType) {
    const confirmed = window.confirm(
      `Delete "${ticket.name}"? Ticket types with ticket records must be deactivated instead.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/ticket-types/${ticket.id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete ticket type.");
      }

      setTicketTypes((current) =>
        current.filter((item) => item.id !== ticket.id)
      );
      setMessage("Ticket type deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete ticket type.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTicketActive(ticket: TicketType) {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/ticket-types/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !ticket.isActive }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update ticket type.");
      }

      setTicketTypes((current) =>
        current.map((item) =>
          item.id === ticket.id
            ? { ...item, isActive: !ticket.isActive }
            : item
        )
      );

      setMessage(ticket.isActive
        ? "Ticket type deactivated."
        : "Ticket type activated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update ticket type.");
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
              Content Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, edit and manage announcements and events across the platform.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadContent()}
              disabled={loading || saving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Refresh
            </button>

            <button
              type="button"
              onClick={openCreateForm}
              disabled={saving}
              className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              + Create {tab === "announcements" ? "Announcement" : "Event"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Total {tab}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {items.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Published</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {publishedCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">Drafts</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {draftCount}
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("announcements");
              setSearch("");
              setFilter("ALL");
              setFormOpen(false);
              setMediaOwnerId(null);
              setMedia([]);
              setError("");
              setMessage("");
            }}
            className={`rounded-xl px-5 py-3 text-sm font-semibold ${
              tab === "announcements"
                ? "bg-blue-700 text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Announcements ({announcements.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("events");
              setSearch("");
              setFilter("ALL");
              setFormOpen(false);
              setMediaOwnerId(null);
              setMedia([]);
              setError("");
              setMessage("");
            }}
            className={`rounded-xl px-5 py-3 text-sm font-semibold ${
              tab === "events"
                ? "bg-blue-700 text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            Events ({events.length})
          </button>
        </div>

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

        {formOpen && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit" : "Create"}{" "}
                  {tab === "announcements" ? "Announcement" : "Event"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Save as a draft or publish when ready.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={submitForm} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {fields.map((field) => (
                  <label
                    key={field.name}
                    className={`block space-y-2 ${
                      field.type === "textarea" ? "md:col-span-2" : ""
                    }`}
                  >
                    <span className="text-sm font-semibold text-slate-700">
                      {field.label}
                      {field.required ? " *" : ""}
                    </span>

                    {field.type === "textarea" ? (
                      <textarea
                        required={field.required}
                        value={form[field.name] || ""}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [field.name]: event.target.value,
                          }))
                        }
                        rows={
                          field.name === "content" ||
                          field.name === "description"
                            ? 6
                            : 3
                        }
                        maxLength={
                          field.name === "summary"
                            ? 500
                            : field.name === "title"
                              ? 200
                              : 50000
                        }
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    ) : (
                      <input
                        type={field.type}
                        required={field.required}
                        value={form[field.name] || ""}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [field.name]: event.target.value,
                          }))
                        }
                        maxLength={field.name === "venue" ? 300 : 200}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    )}
                  </label>
                ))}

                <label className="block space-y-2">
                  <span className="text-sm font-semibold text-slate-700">
                    Publication Status
                  </span>

                  <select
                    value={form.status || "DRAFT"}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <option value="DRAFT">Save as Draft</option>
                    <option value="PUBLISHED">Publish</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Content"}
                </button>

                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 md:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${tab} by title or category...`}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
            >
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">
              All {tab === "announcements" ? "Announcements" : "Events"}
            </h2>

            <span className="text-xs text-slate-500">
              Showing {filteredItems.length} of {items.length}
            </span>
          </div>

          {loading ? (
            <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">
              Loading content...
            </p>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-700">No content found</p>
              <p className="mt-2 text-sm text-slate-500">
                Create your first{" "}
                {tab === "announcements" ? "announcement" : "event"}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                          {item.category}
                        </span>

                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            item.status === "PUBLISHED"
                              ? "bg-green-50 text-green-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-bold text-slate-900">
                        {item.title}
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                        {"summary" in item
                          ? item.summary
                          : item.description}
                      </p>

                      <p className="mt-3 text-xs text-slate-400">
                        Created {new Date(item.createdAt).toLocaleString()}
                      </p>

                      {"startDate" in item && (
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(item.startDate).toLocaleString()} ·{" "}
                          {item.venue}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-start gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditForm(item)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void openMediaManager(item)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {mediaOwnerId === item.id
                          ? "Close Media"
                          : "Manage Media"}
                      </button>

                      {tab === "events" && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void openTicketManager(item as EventItem)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          {ticketOwnerId === item.id ? "Close Tickets" : "Manage Tickets"}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void changeStatus(item)}
                        className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {item.status === "PUBLISHED"
                          ? "Unpublish"
                          : "Publish"}
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void deleteItem(item)}
                        className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {mediaOwnerId === item.id && (
                    <div className="mt-6 border-t border-slate-200 pt-5">
                      <div className="mb-4">
                        <h4 className="font-bold text-slate-900">
                          Media Manager
                        </h4>
                        <p className="mt-1 text-sm text-slate-500">
                          Add images and videos to this{" "}
                          {tab === "announcements"
                            ? "announcement"
                            : "event"}
                          .
                        </p>
                      </div>

                      <form
                        onSubmit={addMedia}
                        className="space-y-4 rounded-xl bg-slate-50 p-4"
                      >
                        <div className="grid gap-4 md:grid-cols-2">
                          <label className="block space-y-2">
                            <span className="text-sm font-semibold text-slate-700">
                              Media Type
                            </span>

                            <select
                              value={mediaForm.type}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  type: event.target.value as
                                    | "IMAGE"
                                    | "VIDEO",
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                            >
                              <option value="IMAGE">Image</option>
                              <option value="VIDEO">Video</option>
                            </select>
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-semibold text-slate-700">
                              Media URL *
                            </span>

                            <input
                              type="url"
                              required
                              value={mediaForm.url}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  url: event.target.value,
                                }))
                              }
                              placeholder="https://example.com/media.jpg"
                              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-semibold text-slate-700">
                              Alt Text
                            </span>

                            <input
                              type="text"
                              maxLength={300}
                              value={mediaForm.altText}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  altText: event.target.value,
                                }))
                              }
                              placeholder="Describe the image"
                              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-semibold text-slate-700">
                              Caption
                            </span>

                            <input
                              type="text"
                              maxLength={500}
                              value={mediaForm.caption}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  caption: event.target.value,
                                }))
                              }
                              placeholder="Optional caption"
                              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                            />
                          </label>

                          <label className="block space-y-2">
                            <span className="text-sm font-semibold text-slate-700">
                              Display Order
                            </span>

                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={mediaForm.sortOrder}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  sortOrder: event.target.value,
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                            />
                          </label>

                          <label className="flex items-center gap-3 self-end rounded-xl border border-slate-200 bg-white p-3">
                            <input
                              type="checkbox"
                              checked={mediaForm.isFeatured}
                              onChange={(event) =>
                                setMediaForm((current) => ({
                                  ...current,
                                  isFeatured: event.target.checked,
                                }))
                              }
                              className="h-4 w-4"
                            />
                            <span className="text-sm font-semibold text-slate-700">
                              Featured media
                            </span>
                          </label>
                        </div>

                        <button
                          type="submit"
                          disabled={saving}
                          className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Add Media"}
                        </button>
                                            </form>

                      <div className="mt-5 space-y-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                        <div>
                          <h5 className="font-bold text-slate-900">
                            Upload Multiple Files
                          </h5>
                          <p className="mt-1 text-sm text-slate-500">
                            Select multiple images and videos from your computer.
                            Maximum 10 files per upload.
                          </p>
                        </div>

                        <label className="block cursor-pointer rounded-xl border-2 border-dashed border-blue-300 bg-white p-6 text-center hover:bg-blue-50">
                          <span className="text-sm font-semibold text-blue-700">
                            + Add Files
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            Images and videos
                          </span>
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
                            className="sr-only"
                            disabled={uploadingFiles}
                            onChange={(event) => {
                              const incoming = Array.from(
                                event.target.files || []
                              );

                              setSelectedFiles((current) =>
                                [...current, ...incoming].slice(0, 10)
                              );

                              event.target.value = "";
                            }}
                          />
                        </label>

                        {selectedFilePreviews.length > 0 && (
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {selectedFilePreviews.map((item, index) => (
                              <div
                                key={`${item.file.name}-${index}`}
                                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                              >
                                {item.file.type.startsWith("image/") ? (
                                  <img
                                    src={item.url}
                                    alt={item.file.name}
                                    className="h-32 w-full object-cover"
                                  />
                                ) : (
                                  <video
                                    src={item.url}
                                    controls
                                    className="h-32 w-full bg-black object-contain"
                                  />
                                )}

                                <div className="p-3">
                                  <p className="break-all text-xs font-semibold text-slate-700">
                                    {item.file.name}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {item.file.type.startsWith("image/")
                                      ? "Image"
                                      : "Video"}{" "}
                                    · {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                                  </p>

                                  <button
                                    type="button"
                                    disabled={uploadingFiles}
                                    onClick={() =>
                                      setSelectedFiles((current) =>
                                        current.filter((_, i) => i !== index)
                                      )
                                    }
                                    className="mt-2 text-xs font-semibold text-red-600 disabled:opacity-50"
                                  >
                                    Remove selection
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={
                            uploadingFiles ||
                            selectedFiles.length === 0
                          }
                          onClick={() => void uploadSelectedFiles()}
                          className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {uploadingFiles
                            ? "Uploading files..."
                            : `Upload ${selectedFiles.length} Selected File(s)`}
                        </button>
                      </div>

                      <div className="mt-5">
                        <h5 className="mb-3 text-sm font-bold text-slate-800">
                          Attached Media
                        </h5>

                        {mediaLoading ? (
                          <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                            Loading media...
                          </p>
                        ) : media.length === 0 ? (
                          <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                            No media has been added yet.
                          </p>
                        ) : (
                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {media.map((mediaItem) => (
                              <div
                                key={mediaItem.id}
                                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                              >
                                {mediaItem.type === "IMAGE" ? (
                                  <img
                                    src={mediaItem.url}
                                    alt={mediaItem.altText || "Content image"}
                                    loading="lazy"
                                    className="h-44 w-full bg-slate-100 object-cover"
                                  />
                                ) : (
                                  <video
                                    src={mediaItem.url}
                                    controls
                                    preload="metadata"
                                    className="h-44 w-full bg-black object-contain"
                                  />
                                )}

                                <div className="space-y-3 p-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                                      {mediaItem.type}
                                    </span>

                                    {mediaItem.isFeatured && (
                                      <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                                        Featured
                                      </span>
                                    )}
                                  </div>

                                  {mediaItem.caption && (
                                    <p className="text-sm text-slate-600">
                                      {mediaItem.caption}
                                    </p>
                                  )}

                                  <p className="break-all text-xs text-slate-400">
                                    {mediaItem.url}
                                  </p>

                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() =>
                                        void toggleFeatured(mediaItem)
                                      }
                                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                    >
                                      {mediaItem.isFeatured
                                        ? "Remove Featured"
                                        : "Set Featured"}
                                    </button>

                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() =>
                                        void deleteMedia(mediaItem)
                                      }
                                      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {tab === "events" && ticketOwnerId === item.id && (
                    <section className="mt-6 border-t border-slate-200 pt-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-slate-900">Event Ticket Types</h4>
                          <p className="mt-1 text-sm text-slate-500">
                            Configure free and paid ticket categories. Payment processing is not enabled yet.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => openTicketForm()}
                          className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          + Add Ticket Type
                        </button>
                      </div>

                      {ticketFormOpen && (
                        <form onSubmit={submitTicketForm} className="mb-5 space-y-4 rounded-xl bg-slate-50 p-4">
                          <h5 className="font-bold text-slate-800">
                            {editingTicketId ? "Edit Ticket Type" : "Create Ticket Type"}
                          </h5>

                          <div className="grid gap-4 md:grid-cols-2">
                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Ticket Name *</span>
                              <input
                                required
                                maxLength={100}
                                value={ticketForm.name}
                                onChange={(e) => setTicketForm((v) => ({ ...v, name: e.target.value }))}
                                placeholder="Regular, VIP, Early Bird"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                            </label>

                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Price (₦) *</span>
                              <input
                                required
                                type="number"
                                min="0"
                                step="0.01"
                                value={ticketForm.priceNaira}
                                onChange={(e) => setTicketForm((v) => ({ ...v, priceNaira: e.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                              <span className="text-xs text-slate-500">Enter 0 for a free ticket.</span>
                            </label>

                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Available Quantity *</span>
                              <input
                                required
                                type="number"
                                min="0"
                                step="1"
                                value={ticketForm.quantity}
                                onChange={(e) => setTicketForm((v) => ({ ...v, quantity: e.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                            </label>

                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Description</span>
                              <input
                                maxLength={500}
                                value={ticketForm.description}
                                onChange={(e) => setTicketForm((v) => ({ ...v, description: e.target.value }))}
                                placeholder="Optional ticket details"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                            </label>

                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Sales Start</span>
                              <input
                                type="datetime-local"
                                value={ticketForm.salesStart}
                                onChange={(e) => setTicketForm((v) => ({ ...v, salesStart: e.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                            </label>

                            <label className="block space-y-2">
                              <span className="text-sm font-semibold text-slate-700">Sales End</span>
                              <input
                                type="datetime-local"
                                value={ticketForm.salesEnd}
                                onChange={(e) => setTicketForm((v) => ({ ...v, salesEnd: e.target.value }))}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                              />
                            </label>

                            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                              <input
                                type="checkbox"
                                checked={ticketForm.isActive}
                                onChange={(e) => setTicketForm((v) => ({ ...v, isActive: e.target.checked }))}
                                className="h-4 w-4"
                              />
                              <span className="text-sm font-semibold text-slate-700">Ticket type active</span>
                            </label>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="submit"
                              disabled={saving}
                              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                            >
                              {saving ? "Saving..." : editingTicketId ? "Save Ticket Changes" : "Create Ticket Type"}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => { setTicketFormOpen(false); setEditingTicketId(null); }}
                              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {ticketLoading ? (
                        <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Loading ticket types...</p>
                      ) : ticketTypes.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No ticket types created for this event yet.</p>
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                          {ticketTypes.map((ticket) => (
                            <div key={ticket.id} className="rounded-xl border border-slate-200 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h5 className="font-bold text-slate-900">{ticket.name}</h5>
                                <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${ticket.isActive ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}>
                                  {ticket.isActive ? "ACTIVE" : "INACTIVE"}
                                </span>
                              </div>
                              <p className="mt-2 text-xl font-bold text-slate-900">
                                {ticket.priceKobo === 0 ? "Free" : `₦${(ticket.priceKobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                              </p>
                              {ticket.description && <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>}
                              <p className="mt-2 text-xs text-slate-500">Quantity available: {ticket.quantity}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                Sales: {ticket.salesStart ? new Date(ticket.salesStart).toLocaleString() : "No start date"} – {ticket.salesEnd ? new Date(ticket.salesEnd).toLocaleString() : "No closing date"}
                              </p>
                              <div className="mt-4 flex flex-wrap gap-2">
                                <button type="button" disabled={saving} onClick={() => openTicketForm(ticket)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Edit</button>
                                <button type="button" disabled={saving} onClick={() => void toggleTicketActive(ticket)} className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50">{ticket.isActive ? "Deactivate" : "Activate"}</button>
                                <button type="button" disabled={saving} onClick={() => void deleteTicketType(ticket)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50">Delete</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                        Paystack is not connected yet. Creating ticket types does not collect payments or issue confirmed paid tickets.
                      </p>
                    </section>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
