
"use client";

import { useCallback, useEffect, useState } from "react";

type NotificationDevice = {
  id: number;
  platform: "WEB" | "ANDROID" | "IOS";
  deviceName: string | null;
  isActive: boolean;
  lastSeenAt: string;
  createdAt: string;
};

type DevicesResponse = {
  success: boolean;
  message?: string;
  devices?: NotificationDevice[];
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function platformName(platform: NotificationDevice["platform"]) {
  switch (platform) {
    case "WEB":
      return "Web Browser";
    case "ANDROID":
      return "Android";
    case "IOS":
      return "iPhone / iPad";
    default:
      return platform;
  }
}

export default function NotificationDeviceManager() {
  const [devices, setDevices] = useState<NotificationDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDevices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/notifications/devices", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });

      const data = (await response.json()) as DevicesResponse;

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to retrieve registered devices."
        );
      }

      setDevices(data.devices || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve registered devices."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDevices();
  }, [loadDevices]);

  async function unregisterDevice(device: NotificationDevice) {
    const confirmed = window.confirm(
      `Unregister ${device.deviceName || platformName(device.platform)}? This device will stop receiving push notifications.`
    );

    if (!confirmed) return;

    setRemovingId(device.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/notifications/devices", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          deviceId: device.id,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to unregister this device."
        );
      }

      setDevices((current) =>
        current.map((item) =>
          item.id === device.id
            ? { ...item, isActive: false }
            : item
        )
      );

      setSuccess("Device unregistered successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to unregister this device."
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Registered Devices
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-600">
            Manage the browsers and devices connected to your
            notification account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDevices()}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">
          Loading registered devices...
        </p>
      ) : devices.length === 0 ? (
        <div className="mt-6 rounded-xl bg-slate-50 px-4 py-8 text-center">
          <p className="font-semibold text-slate-800">
            No registered devices
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Devices will appear here after you enable push notifications
            on a supported browser or mobile app.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {devices.map((device) => (
            <div
              key={device.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">
                    {device.deviceName || platformName(device.platform)}
                  </h3>

                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      device.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {device.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  {platformName(device.platform)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Last active: {formatDate(device.lastSeenAt)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Registered: {formatDate(device.createdAt)}
                </p>
              </div>

              {device.isActive && (
                <button
                  type="button"
                  onClick={() => void unregisterDevice(device)}
                  disabled={removingId !== null}
                  className="w-full rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {removingId === device.id
                    ? "Removing..."
                    : "Unregister"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
