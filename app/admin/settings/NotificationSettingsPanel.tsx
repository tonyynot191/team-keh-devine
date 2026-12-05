
"use client";

import { useCallback, useEffect, useState } from "react";

type NotificationSettings = {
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

const defaultSettings: NotificationSettings = {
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

const channels: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
  status: string;
}[] = [
  {
    key: "inAppNotificationsEnabled",
    title: "In-App Notifications",
    description:
      "Display notifications inside the website and dashboard.",
    status: "Available",
  },
  {
    key: "emailNotificationsEnabled",
    title: "Email Notifications",
    description:
      "Allow the platform to send notifications through email.",
    status: "Resend integrated — sender configuration pending",
  },
  {
    key: "pushNotificationsEnabled",
    title: "Push Notifications",
    description:
      "Allow notifications to be delivered to registered web and mobile devices.",
    status:
      "Firebase Admin configured — client integration pending",
  },
];

const categories: {
  key: keyof NotificationSettings;
  title: string;
  description: string;
}[] = [
  {
    key: "welcomeEmailsEnabled",
    title: "Welcome Emails",
    description: "Welcome messages for newly registered students.",
  },
  {
    key: "accountNotificationsEnabled",
    title: "Account Notifications",
    description: "Account-related updates and important information.",
  },
  {
    key: "eventNotificationsEnabled",
    title: "Event Notifications",
    description: "Campus events, announcements and event updates.",
  },
  {
    key: "ticketNotificationsEnabled",
    title: "Ticket Notifications",
    description: "Ticket registrations, reservations and booking updates.",
  },
  {
    key: "adminNotificationsEnabled",
    title: "Administrator Notifications",
    description: "Important platform activity and administrative alerts.",
  },
  {
    key: "maintenanceNotificationsEnabled",
    title: "Maintenance Notifications",
    description: "Planned maintenance and service interruption notices.",
  },
];

function normalizeSettings(value: unknown): NotificationSettings {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return defaultSettings;
  }

  const saved = value as Record<string, unknown>;

  return Object.fromEntries(
    Object.entries(defaultSettings).map(([key, defaultValue]) => [
      key,
      typeof saved[key] === "boolean" ? saved[key] : defaultValue,
    ])
  ) as NotificationSettings;
}

export default function NotificationSettingsPanel() {
  const [settings, setSettings] =
    useState<NotificationSettings>(defaultSettings);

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
        throw new Error(
          data.message || "Unable to load notification settings."
        );
      }

      const saved = data.settings.find(
        (item: { category: string; value: unknown }) =>
          item.category === "NOTIFICATIONS"
      );

      setSettings(normalizeSettings(saved?.value));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notification settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function updateSetting(
    key: keyof NotificationSettings,
    checked: boolean
  ) {
    setSettings((current) => ({
      ...current,
      [key]: checked,
    }));

    setNotice("");
    setError("");
  }

  async function saveSettings() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: "NOTIFICATIONS",
          value: settings,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save notification settings."
        );
      }

      setNotice("Notification settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save notification settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Loading notification settings...
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-slate-900">
            Notification Delivery Channels
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Control which delivery methods the platform is allowed to use.
          </p>
        </div>

        {channels.map((channel) => (
          <label
            key={channel.key}
            className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">
                {channel.title}
              </span>

              <span className="mt-1 block text-xs leading-5 text-slate-500">
                {channel.description}
              </span>

              <span className="mt-2 inline-block text-xs font-medium text-slate-500">
                {channel.status}
              </span>
            </span>

            <input
              type="checkbox"
              checked={settings[channel.key]}
              onChange={(event) =>
                updateSetting(channel.key, event.target.checked)
              }
              className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
            />
          </label>
        ))}
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-slate-900">
            Notification Categories
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Control which types of notifications the platform may generate.
            These category settings are separate from delivery channels.
          </p>
        </div>

        {categories.map((category) => (
          <label
            key={category.key}
            className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">
                {category.title}
              </span>

              <span className="mt-1 block text-xs leading-5 text-slate-500">
                {category.description}
              </span>
            </span>

            <input
              type="checkbox"
              checked={settings[category.key]}
              onChange={(event) =>
                updateSetting(category.key, event.target.checked)
              }
              className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
            />
          </label>
        ))}
      </section>

      <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <h3 className="text-sm font-semibold text-blue-900">
          Delivery Integration Status
        </h3>

        <div className="mt-3 space-y-2 text-xs leading-5 text-blue-800">
          <p>
            In-app notifications are implemented and available on the website.
          </p>

          <p>
            Email integration is implemented using Resend. API credentials
            and a verified sender are still required to activate sending.
          </p>

          <p>
            Firebase Admin SDK is configured on the server. Push delivery
            logic, device registration and per-device delivery tracking
            are implemented. Web client integration, Android/iOS integration
            and device testing are still pending.
          </p>

          <p>
            iOS delivery will also require Apple Push Notification service
            configuration through Firebase.
          </p>

          <p>
            Enabling a channel here does not bypass individual user preferences.
          </p>
        </div>
      </section>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Notification Settings"}
        </button>
      </div>
    </div>
  );
}
