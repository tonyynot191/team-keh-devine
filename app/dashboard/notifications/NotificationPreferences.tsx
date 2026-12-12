
"use client";

import { useCallback, useEffect, useState } from "react";
import { registerBrowserForPush, listenForForegroundMessages } from "@/lib/push/firebase-client";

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

const DEFAULT_PREFERENCES: Preferences = {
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

const CHANNELS: {
  key: keyof Preferences;
  title: string;
  description: string;
  availability: string;
}[] = [
  {
    key: "inAppNotificationsEnabled",
    title: "In-App Notifications",
    description: "Show notifications in your account notification centre.",
    availability: "Available",
  },
  {
    key: "emailNotificationsEnabled",
    title: "Email Notifications",
    description: "Receive eligible platform updates through your email.",
    availability: "Resend integrated - sender configuration pending",
  },
  {
    key: "pushNotificationsEnabled",
    title: "Push Notifications",
    description: "Receive alerts on supported browsers and mobile devices.",
    availability: "Firebase installation ID registration integrated",
  },
];

const CATEGORIES: {
  key: keyof Preferences;
  title: string;
  description: string;
}[] = [
  {
    key: "welcomeEmailsEnabled",
    title: "Welcome Emails",
    description: "Welcome messages and onboarding information.",
  },
  {
    key: "accountNotificationsEnabled",
    title: "Account Updates",
    description: "Important account-related information and alerts.",
  },
  {
    key: "eventNotificationsEnabled",
    title: "Event Updates",
    description: "Campus events, changes and announcements.",
  },
  {
    key: "ticketNotificationsEnabled",
    title: "Ticket Updates",
    description: "Ticket registrations, bookings and cancellations.",
  },
  {
    key: "adminNotificationsEnabled",
    title: "Administrator Updates",
    description: "Important platform administration announcements.",
  },
  {
    key: "maintenanceNotificationsEnabled",
    title: "Maintenance Updates",
    description: "Planned maintenance and service interruptions.",
  },
];

function normalizePreferences(value: unknown): Preferences {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return DEFAULT_PREFERENCES;
  }

  const saved = value as Record<string, unknown>;

  return Object.fromEntries(
    Object.entries(DEFAULT_PREFERENCES).map(([key, defaultValue]) => [
      key,
      typeof saved[key] === "boolean" ? saved[key] : defaultValue,
    ])
  ) as Preferences;
}

export default function NotificationPreferences() {
  const [preferences, setPreferences] =
    useState<Preferences>(DEFAULT_PREFERENCES);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [registeringPush, setRegisteringPush] = useState(false);
  const [pushRegistered, setPushRegistered] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pushError, setPushError] = useState("");
  const [pushNotice, setPushNotice] = useState("");

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/notifications/preferences", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load notification preferences."
        );
      }

      setPreferences(normalizePreferences(data.preferences));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notification preferences."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    void listenForForegroundMessages((payload) => {
      const title =
        payload.notification?.title ||
        payload.data?.title ||
        "Team Keh & Devine";

      const message =
        payload.notification?.body ||
        payload.data?.message ||
        "You have a new notification.";

      setPushNotice(`${title}: ${message}`);

      if (Notification.permission === "granted") {
        void navigator.serviceWorker.ready.then((registration) =>
          registration.showNotification(title, {
            body: message,
            icon: "/icon-192.png",
            data: {
              link: payload.data?.link || "/dashboard/notifications",
            },
          })
        );
      }
    }).then((stopListening) => {
      if (cancelled) {
        stopListening?.();
      } else {
        unsubscribe = stopListening;
      }
    }).catch((listenerError) => {
      console.error("Foreground push listener failed:", listenerError);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  function updatePreference(key: keyof Preferences, checked: boolean) {
    setPreferences((current) => ({
      ...current,
      [key]: checked,
    }));

    setNotice("");
    setError("");
  }

  async function savePreferences() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ preferences }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save notification preferences."
        );
      }

      setPreferences(normalizePreferences(data.preferences));
      setNotice("Your notification preferences have been saved.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save notification preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  async function enablePushNotifications() {
    setRegisteringPush(true);
    setPushError("");
    setPushNotice("");

    try {
      if (
        typeof window === "undefined" ||
        !("Notification" in window)
      ) {
        throw new Error(
          "This browser does not support push notifications."
        );
      }

      if (!("serviceWorker" in navigator)) {
        throw new Error(
          "This browser does not support service workers."
        );
      }

      if (!window.isSecureContext) {
        throw new Error(
          "Push notifications require a secure connection (HTTPS)."
        );
      }

      // Request permission only after the user clicks the button.
      let permission = Notification.permission;

      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      if (permission !== "granted") {
        throw new Error(
          permission === "denied"
            ? "Notification permission is blocked. Allow notifications in your browser settings and try again."
            : "Notification permission was not granted."
        );
      }

      // Wait for the existing root service worker registration.
      const registration = await navigator.serviceWorker.ready;

      // Register this browser and retrieve its FCM registration token.
const token = await registerBrowserForPush(registration);

// Register this browser with the authenticated account.
const response = await fetch("/api/notifications/devices", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    platform: "WEB",
    token,
    deviceName: navigator.userAgent.slice(0, 100),
  }),
});

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to register this browser."
        );
      }

      setPushRegistered(true);
      setPushNotice(
        "This browser has been registered successfully for push notifications."
      );
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : "Unable to enable push notifications."
      );
    } finally {
      setRegisteringPush(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading your notification preferences...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {notice}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Notification Delivery Channels
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Choose how you want to receive platform notifications.
          </p>
        </div>

        <div className="space-y-3">
          {CHANNELS.map((channel) => (
            <label
              key={channel.key}
              className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">
                  {channel.title}
                </span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {channel.description}
                </span>

                <span className="mt-2 block text-xs font-medium text-slate-500">
                  {channel.availability}
                </span>
              </span>

              <input
                type="checkbox"
                checked={preferences[channel.key]}
                onChange={(event) =>
                  updatePreference(channel.key, event.target.checked)
                }
                className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Browser Push Registration
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            Register this browser to receive push notifications from
            Team Keh &amp; Devine. Your browser will ask for permission
            when you choose to enable this feature.
          </p>
        </div>

        {pushError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {pushError}
          </div>
        )}

        {pushNotice && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            {pushNotice}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {pushRegistered
                ? "Browser registration successful"
                : "This browser is not registered yet"}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Push delivery also requires the Push Notifications
              preference above and administrator permission.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void enablePushNotifications()}
            disabled={registeringPush}
            className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {registeringPush
              ? "Registering Browser..."
              : pushRegistered
                ? "Register Again"
                : "Enable Push Notifications"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Notification Categories
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Choose which types of notifications you want to receive.
            These preferences are independent of your delivery channels.
          </p>
        </div>

        <div className="space-y-3">
          {CATEGORIES.map((category) => (
            <label
              key={category.key}
              className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200"
            >
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  {category.title}
                </span>

                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {category.description}
                </span>
              </span>

              <input
                type="checkbox"
                checked={preferences[category.key]}
                onChange={(event) =>
                  updatePreference(category.key, event.target.checked)
                }
                className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <h3 className="text-sm font-semibold text-blue-900">
          Delivery Availability
        </h3>

        <p className="mt-1 text-sm leading-6 text-blue-800">
          In-app notifications are available. Email delivery is
          implemented using Resend but still requires API credentials
          and a verified sender. Firebase Admin and browser FCM token
          registration are integrated. Actual push delivery still
          requires successful registration and testing. Android and
          iOS client integration and device testing remain pending.
          iOS delivery also requires Apple Push Notification service
          configuration through Firebase. Administrator settings may
          restrict individual delivery channels.
        </p>
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={() => void loadPreferences()}
          disabled={saving || registeringPush}
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          Reload Preferences
        </button>

        <button
          type="button"
          onClick={() => void savePreferences()}
          disabled={saving || registeringPush}
          className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}





