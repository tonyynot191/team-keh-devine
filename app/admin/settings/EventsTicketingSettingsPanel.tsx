
"use client";

import { useCallback, useEffect, useState } from "react";

type EventsTicketingConfig = {
  eventCreationEnabled: boolean;
  publicEventPublishingEnabled: boolean;
  ticketSalesEnabled: boolean;
  attendeeRegistrationEnabled: boolean;
  requireLoginToPurchase: boolean;
  allowMultipleTickets: boolean;
  maxTicketsPerOrder: number;
  bookingCancellationEnabled: boolean;
  cancellationDeadlineHours: number;
  defaultCurrency: string;
};

const defaultSettings: EventsTicketingConfig = {
  eventCreationEnabled: true,
  publicEventPublishingEnabled: true,
  ticketSalesEnabled: true,
  attendeeRegistrationEnabled: true,
  requireLoginToPurchase: true,
  allowMultipleTickets: true,
  maxTicketsPerOrder: 5,
  bookingCancellationEnabled: false,
  cancellationDeadlineHours: 24,
  defaultCurrency: "NGN",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500";

const buttonClass =
  "rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60";

export default function EventsTicketingSettingsPanel() {
  const [settings, setSettings] =
    useState<EventsTicketingConfig>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/settings", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load settings.");
      }

      const savedSettings = data.settings?.find(
        (item: {
          category: string;
          value: EventsTicketingConfig;
        }) => item.category === "EVENTS_TICKETING"
      );

      if (savedSettings) {
                setSettings({
          ...defaultSettings,
          ...savedSettings.value,
          requireLoginToPurchase: true,
          defaultCurrency: "NGN",
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Events & Ticketing settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function updateSetting<K extends keyof EventsTicketingConfig>(
    key: K,
    value: EventsTicketingConfig[K]
  ) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveSettings() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (
        !Number.isSafeInteger(settings.maxTicketsPerOrder) ||
        settings.maxTicketsPerOrder < 1 ||
        settings.maxTicketsPerOrder > 100
      ) {
        throw new Error("Maximum tickets per order must be between 1 and 100.");
      }

      if (
        !Number.isSafeInteger(settings.cancellationDeadlineHours) ||
        settings.cancellationDeadlineHours < 0 ||
        settings.cancellationDeadlineHours > 8760
      ) {
        throw new Error(
          "Cancellation deadline must be between 0 and 8760 hours."
        );
      }

      if (!["NGN", "USD", "GBP"].includes(settings.defaultCurrency)) {
        throw new Error("Please select a supported currency.");
      }

      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
                body: JSON.stringify({
          category: "EVENTS_TICKETING",
          value: {
            ...settings,
            requireLoginToPurchase: true,
            defaultCurrency: "NGN",
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save Events & Ticketing settings."
        );
      }

      setNotice("Events & Ticketing settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  const toggleOptions: {
    key: keyof Pick<
      EventsTicketingConfig,
      | "eventCreationEnabled"
      | "publicEventPublishingEnabled"
      | "ticketSalesEnabled"
      | "attendeeRegistrationEnabled"
      | "requireLoginToPurchase"
      | "allowMultipleTickets"
      | "bookingCancellationEnabled"
    >;
    title: string;
    description: string;
  }[] = [
    {
      key: "eventCreationEnabled",
      title: "Enable Event Creation",
      description: "Allow authorised platform users to create events.",
    },
    {
      key: "publicEventPublishingEnabled",
      title: "Allow Public Event Publishing",
      description: "Allow events to be published and displayed publicly.",
    },
    {
      key: "ticketSalesEnabled",
      title: "Enable Ticket Sales",
      description: "Allow ticket types to be made available for purchase.",
    },
    {
      key: "attendeeRegistrationEnabled",
      title: "Enable Attendee Registration",
      description: "Allow attendees to register for available events.",
    },
    
    {
      key: "allowMultipleTickets",
      title: "Allow Multiple Tickets per Order",
      description: "Allow customers to purchase more than one ticket per order.",
    },
    {
      key: "bookingCancellationEnabled",
      title: "Allow Booking Cancellation",
      description: "Enable booking cancellation according to the configured deadline.",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Events & Ticketing Configuration
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Configure event publishing, ticket sales and attendee booking policies.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">
          Loading Events & Ticketing settings...
        </p>
      ) : (
        <>
          <section className="space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900">
                Event and Ticket Controls
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Manage the main event and ticketing permissions.
              </p>
            </div>

            {toggleOptions.map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
              >
                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    {item.description}
                  </span>
                </span>

                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(event) =>
                    updateSetting(item.key, event.target.checked)
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
                />
              </label>
            ))}
          </section>

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-semibold text-blue-900">
                Login Required for Ticket Purchases
              </p>
              <p className="mt-1 text-xs leading-5 text-blue-800">
                Students must sign in before registering for tickets.
                Guest checkout is not currently supported.
              </p>
            </div> 

          <section className="space-y-5 border-t border-slate-100 pt-6">
            <div>
              <h4 className="font-semibold text-slate-900">
                Purchase Limits
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Set limits for tickets purchased in a single order.
              </p>
            </div>

            <div className="max-w-md">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Maximum Tickets per Order
              </label>
              <input
                type="number"
                min="1"
                max="100"
                step="1"
                className={inputClass}
                value={settings.maxTicketsPerOrder}
                onChange={(event) =>
                  updateSetting(
                    "maxTicketsPerOrder",
                    Number(event.target.value)
                  )
                }
              />
              <p className="mt-1 text-xs text-slate-500">
                Choose a value between 1 and 100.
              </p>
            </div>
          </section>

          <section className="space-y-5 border-t border-slate-100 pt-6">
            <div>
              <h4 className="font-semibold text-slate-900">
                Cancellation Policy
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Configure the cancellation window for ticket bookings.
              </p>
            </div>

            <div className="max-w-md">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Cancellation Deadline (Hours)
              </label>
              <input
                type="number"
                min="0"
                max="8760"
                step="1"
                className={inputClass}
                value={settings.cancellationDeadlineHours}
                onChange={(event) =>
                  updateSetting(
                    "cancellationDeadlineHours",
                    Number(event.target.value)
                  )
                }
              />
              <p className="mt-1 text-xs text-slate-500">
                Cancellations are restricted according to this deadline before the event starts.
              </p>
            </div>
          </section>

                    <section className="max-w-md space-y-4 border-t border-slate-100 pt-6">
            <div>
              <h4 className="font-semibold text-slate-900">
                Currency Configuration
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                The current ticket pricing and order system supports Nigerian
                Naira only.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Default Currency
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                Nigerian Naira (NGN)
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Additional currencies will become available when multi-currency
                pricing and payment support are implemented.
              </p>
            </div>
          </section>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={saveSettings}
              disabled={saving || loading}
              className={buttonClass}
            >
              {saving ? "Saving..." : "Save Events & Ticketing Settings"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
