"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Preferences = {
  emailNotificationsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  inAppNotificationsEnabled: boolean;
  welcomeEmailsEnabled: boolean;
  accountNotificationsEnabled: boolean;
  eventNotificationsEnabled: boolean;
  ticketNotificationsEnabled: boolean;
  adminNotificationsEnabled: boolean;
  maintenanceNotificationsEnabled: boolean;
};

const defaultPreferences: Preferences = {
  emailNotificationsEnabled: false,
  pushNotificationsEnabled: false,
  inAppNotificationsEnabled: true,
  welcomeEmailsEnabled: true,
  accountNotificationsEnabled: true,
  eventNotificationsEnabled: true,
  ticketNotificationsEnabled: true,
  adminNotificationsEnabled: true,
  maintenanceNotificationsEnabled: true,
};

const groups = [
  {
    title: "Delivery methods",
    description: "Choose how Team Keh & Devine can notify you.",
    items: [
      { key: "inAppNotificationsEnabled", label: "In-app notifications", detail: "Notifications inside the app." },
      { key: "pushNotificationsEnabled", label: "Push notifications", detail: "Alerts sent to your device." },
      { key: "emailNotificationsEnabled", label: "Email notifications", detail: "Notifications sent to your email address." },
    ],
  },
  {
    title: "Notification categories",
    description: "Choose which updates you want to receive.",
    items: [
      { key: "welcomeEmailsEnabled", label: "Welcome messages", detail: "Welcome and onboarding messages." },
      { key: "accountNotificationsEnabled", label: "Account updates", detail: "Important updates about your account." },
      { key: "eventNotificationsEnabled", label: "Events", detail: "Event announcements and updates." },
      { key: "ticketNotificationsEnabled", label: "Tickets", detail: "Ticket orders and registration updates." },
      { key: "adminNotificationsEnabled", label: "Administrative updates", detail: "Important announcements from the administration." },
      { key: "maintenanceNotificationsEnabled", label: "Maintenance notices", detail: "Scheduled maintenance and service updates." },
    ],
  },
] as const;

export default function NotificationSettingsPage() {
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPreferences() {
      try {
        const response = await fetch("/api/notifications/preferences", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load notification settings.");
        }

        if (active) setPreferences(data.preferences);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load notification settings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPreferences();

    return () => {
      active = false;
    };
  }, []);

  function updatePreference(key: keyof Preferences, value: boolean) {
    setPreferences((current) => ({ ...current, [key]: value }));
    setMessage("");
  }

  async function savePreferences() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save notification settings.");
      }

      setPreferences(data.preferences);
      setMessage("Your notification settings have been saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save notification settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen w-full min-w-0 bg-slate-50 px-4 pb-28 pt-6 text-slate-900 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/app"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          <span aria-hidden="true">←</span> Back to app
        </Link>

        <header className="mb-7 mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
            Preferences
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Notifications settings
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Manage the notifications and updates you receive from Team Keh & Devine.
          </p>
        </header>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading your notification settings...
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section
                key={group.title}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
                  <h2 className="font-bold">{group.title}</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {group.description}
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const key = item.key as keyof Preferences;

                    return (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center justify-between gap-4 px-4 py-4 sm:px-5"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800">
                            {item.label}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {item.detail}
                          </span>
                        </span>

                        <input
                          type="checkbox"
                          checked={preferences[key]}
                          onChange={(event) =>
                            updatePreference(key, event.target.checked)
                          }
                          className="h-5 w-5 shrink-0 cursor-pointer accent-blue-700"
                          aria-label={item.label}
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                {message}
              </p>
            )}

            <button
              type="button"
              onClick={() => void savePreferences()}
              disabled={saving}
              className="w-full rounded-xl bg-blue-800 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving settings..." : "Save notification settings"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
