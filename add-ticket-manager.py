from pathlib import Path

p = Path("app/admin/content/ContentClient.tsx")
s = p.read_text(encoding="utf-8-sig")

def replace_once(old, new, label):
    global s
    if old not in s:
        raise SystemExit(f"Could not find insertion point: {label}. No file changes saved.")
    s = s.replace(old, new, 1)

replace_once(
'''type Tab = "announcements" | "events";''',
'''type TicketType = {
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

type Tab = "announcements" | "events";''',
"TicketType definition"
)

replace_once(
'''const emptyMediaForm: MediaFormValues = {''',
'''const emptyTicketForm: TicketFormValues = {
  name: "",
  description: "",
  priceNaira: "0",
  quantity: "100",
  salesStart: "",
  salesEnd: "",
  isActive: true,
};

const emptyMediaForm: MediaFormValues = {''',
"Ticket form defaults"
)

replace_once(
'''  const fields = tab === "announcements" ? announcementFields : eventFields;''',
'''  const [ticketOwnerId, setTicketOwnerId] = useState<number | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketFormOpen, setTicketFormOpen] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState<number | null>(null);
  const [ticketForm, setTicketForm] = useState<TicketFormValues>({
    ...emptyTicketForm,
  });

  const fields = tab === "announcements" ? announcementFields : eventFields;''',
"Ticket state"
)

replace_once(
'''  return (
    <main className="min-h-screen bg-slate-100">''',
'''  async function openTicketManager(item: EventItem) {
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
    <main className="min-h-screen bg-slate-100">''',
"Ticket management functions"
)

replace_once(
'''                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void changeStatus(item)}''',
'''                      {tab === "events" && (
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
                        onClick={() => void changeStatus(item)}''',
"Manage Tickets button"
)

ticket_ui = '''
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
'''

needle = '''                </article>'''
pos = s.rfind(needle)
if pos < 0:
    raise SystemExit("Could not find event card closing point. No file changes saved.")
s = s[:pos] + ticket_ui + s[pos:]

p.write_text(s, encoding="utf-8")
print("Ticket management integrated into ContentClient.tsx")
