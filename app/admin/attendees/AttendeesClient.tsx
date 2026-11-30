"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Attendee = {
  id: number;
  ticketNumber: string;
  status: string;
  checkedInAt: string | null;
  createdAt: string;
  eventId: number;
  eventTitle: string;
  ticketType: string;
  orderNumber: string;
  paymentStatus: string;
  purchaserName: string;
  purchaserEmail: string;
};

type CheckInResult = {
  success?: boolean;
  message?: string;
  error?: string;
  attendee?: {
    ticketNumber: string;
    eventTitle: string;
    ticketType: string;
    purchaserName: string;
    purchaserEmail: string;
    paymentStatus: string;
    checkedInAt: string;
  };
};

export default function AttendeesClient() {
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [token, setToken] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState("");
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const loadAttendees = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/attendees", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load attendees.");
      }

      setAttendees(data.attendees || []);
    } catch (error) {
      setResult({
        error: error instanceof Error ? error.message : "Unable to load attendees.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAttendees();
  }, [loadAttendees]);

  useEffect(() => {
  if (!scannerOpen) return;

  let active = true;
  let scanner: import("html5-qrcode").Html5Qrcode | null = null;
  let started = false;

  async function startScanner() {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");

      if (!active) return;

      const reader = new Html5Qrcode("attendee-qr-reader");
      scanner = reader;

      await reader.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText: string) => {
          if (!active) return;

          setToken(decodedText);
          setScannerOpen(false);
          setScannerError("");
        },
        () => undefined
      );

      started = true;

      if (!active) {
        await reader.stop().catch(() => undefined);
        started = false;
        reader.clear();
      }
    } catch (error) {
      if (active) {
        setScannerError(
          error instanceof Error
            ? error.message
            : "Unable to start the camera. Check camera permissions."
        );
      }
    }
  }

  void startScanner();

  return () => {
    active = false;

    if (scanner && started) {
      void scanner.stop()
        .then(() => {
          started = false;
          scanner?.clear();
        })
        .catch(() => {
          started = false;
        });
    }
  };
}, [scannerOpen]);

  const events = useMemo(() => {
    const map = new Map<number, string>();
    attendees.forEach((attendee) => {
      map.set(attendee.eventId, attendee.eventTitle);
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [attendees]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return attendees.filter((attendee) => {
      const matchesSearch =
        !query ||
        [
          attendee.purchaserName,
          attendee.purchaserEmail,
          attendee.orderNumber,
          attendee.ticketNumber,
          attendee.eventTitle,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesEvent =
        eventFilter === "ALL" || String(attendee.eventId) === eventFilter;

      const matchesStatus =
        statusFilter === "ALL" || attendee.status === statusFilter;

      return matchesSearch && matchesEvent && matchesStatus;
    });
  }, [attendees, search, eventFilter, statusFilter]);

  async function checkInTicket(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token.trim()) {
      setResult({ error: "Scan a ticket QR code or enter its token." });
      return;
    }

    setCheckingIn(true);
    setResult(null);

    try {
      const response = await fetch("/api/admin/attendees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrToken: token.trim() }),
      });

      const data: CheckInResult = await response.json();
      setResult(data);

      if (response.ok) {
        setToken("");
        await loadAttendees();
      }
    } catch {
      setResult({ error: "A network error occurred. Please try again." });
    } finally {
      setCheckingIn(false);
    }
  }

  const confirmedCount = attendees.filter((item) => item.status === "CONFIRMED").length;
  const checkedInCount = attendees.filter((item) => item.status === "CHECKED_IN").length;
  const pendingCount = attendees.filter((item) => item.status === "PENDING_PAYMENT").length;

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Team Keh & Devine
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Attendee Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review registrations and verify event entry tickets.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="/admin"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Admin Dashboard
            </a>
            <button
              onClick={() => void loadAttendees()}
              className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-6 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            ["Confirmed", confirmedCount],
            ["Checked In", checkedInCount],
            ["Payment Pending", pendingCount],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {Number(value).toLocaleString()}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Verify Event Ticket</h2>
          <p className="mt-1 text-sm text-slate-500">
            Scan the QR code on a confirmed ticket. Each ticket can only be checked in once.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setScannerError("");
                setScannerOpen((open) => !open);
              }}
              className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {scannerOpen ? "Close Camera" : "Open QR Scanner"}
            </button>
          </div>

          {scannerOpen && (
            <div className="mt-4 max-w-md rounded-xl border border-slate-200 p-4">
              <div id="attendee-qr-reader" className="w-full" />
              {scannerError && (
                <p className="mt-3 text-sm text-red-600">{scannerError}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Allow camera access and position the ticket QR code inside the frame.
              </p>
            </div>
          )}

          <form onSubmit={checkInTicket} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Scanned QR token appears here"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={checkingIn || !token.trim()}
              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkingIn ? "Verifying..." : "Verify & Check In"}
            </button>
          </form>

          {result && (
            <div className={`mt-4 rounded-xl border p-4 ${
              result.success
                ? "border-emerald-200 bg-emerald-50"
                : "border-red-200 bg-red-50"
            }`}>
              <p className={`font-semibold ${result.success ? "text-emerald-800" : "text-red-800"}`}>
                {result.success ? result.message : result.error}
              </p>

              {result.attendee && (
                <div className="mt-3 space-y-1 text-sm text-slate-700">
                  <p><strong>Attendee:</strong> {result.attendee.purchaserName}</p>
                  <p><strong>Event:</strong> {result.attendee.eventTitle}</p>
                  <p><strong>Ticket:</strong> {result.attendee.ticketNumber}</p>
                  <p><strong>Category:</strong> {result.attendee.ticketType}</p>
                  <p><strong>Email:</strong> {result.attendee.purchaserEmail}</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Registered Attendees</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and filter ticket registrations across events.
            </p>
          </div>

          <div className="mb-5 grid gap-3 md:grid-cols-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, order or ticket..."
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600"
            />

            <select
              value={eventFilter}
              onChange={(event) => setEventFilter(event.target.value)}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
            >
              <option value="ALL">All events</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>{event.title}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
            >
              <option value="ALL">All ticket statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked in</option>
              <option value="PENDING_PAYMENT">Payment pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <p className="mb-3 text-xs text-slate-500">
            Showing {filtered.length.toLocaleString()} of {attendees.length.toLocaleString()} tickets
          </p>

          {loading ? (
            <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">
              Loading attendees...
            </p>
          ) : filtered.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">
              No matching attendee records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">Attendee</th>
                    <th className="px-3 py-3">Event</th>
                    <th className="px-3 py-3">Ticket</th>
                    <th className="px-3 py-3">Order</th>
                    <th className="px-3 py-3">Payment</th>
                    <th className="px-3 py-3">Ticket Status</th>
                    <th className="px-3 py-3">Check-in</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((attendee) => (
                    <tr key={attendee.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-900">{attendee.purchaserName}</p>
                        <p className="mt-1 text-xs text-slate-500">{attendee.purchaserEmail}</p>
                      </td>
                      <td className="px-3 py-4 text-slate-700">{attendee.eventTitle}</td>
                      <td className="px-3 py-4">
                        <p className="font-medium text-slate-800">{attendee.ticketType}</p>
                        <p className="mt-1 text-xs text-slate-500">{attendee.ticketNumber}</p>
                      </td>
                      <td className="px-3 py-4 text-slate-600">{attendee.orderNumber}</td>
                      <td className="px-3 py-4 text-slate-600">{attendee.paymentStatus.replaceAll("_", " ")}</td>
                      <td className="px-3 py-4">
                        <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          attendee.status === "CONFIRMED"
                            ? "bg-emerald-50 text-emerald-700"
                            : attendee.status === "CHECKED_IN"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-amber-50 text-amber-700"
                        }`}>
                          {attendee.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-xs text-slate-500">
                        {attendee.checkedInAt
                          ? new Date(attendee.checkedInAt).toLocaleString()
                          : "Not checked in"}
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