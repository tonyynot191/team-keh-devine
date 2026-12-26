"use client";

import { registerBrowserForPush } from "@/lib/push/firebase-client";

// How many browsers this account has registered for push.
export async function countActiveDevices(appMode = false): Promise<number | null> {
  try {
    const response = await fetch("/api/notifications/devices", {
      cache: "no-store",
      headers: appMode ? { "x-team-keh-client": "app" } : {},
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success || !Array.isArray(data.devices)) return null;
    return (data.devices as Array<{ platform: string; isActive: boolean }>).filter(
      (device) => device?.platform === "WEB" && device.isActive
    ).length;
  } catch {
    // Network or fetch failure: the registration state is simply unknown.
    return null;
  }
}

// Call only from a button press: it asks permission and turns push on.
export async function enablePush(appMode = false) {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("This browser does not support push notifications.");
  }
  const permission =
    Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
  if (permission !== "granted") {
    throw new Error("Allow notifications in your browser settings, then try again.");
  }
  // Without this check, development builds would wait forever.
  if (!(await navigator.serviceWorker.getRegistration())) {
    throw new Error("Push works only on the deployed (production) app.");
  }
  const token = await registerBrowserForPush(await navigator.serviceWorker.ready);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (appMode) headers["x-team-keh-client"] = "app";

  async function send(url: string, method: string, body?: unknown) {
    const response = await fetch(url, {
      method,
      headers,
      cache: "no-store",
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to turn on push notifications.");
    }
    return data;
  }

  await send("/api/notifications/devices", "POST", {
    platform: "WEB",
    token,
    deviceName: navigator.userAgent.slice(0, 100),
  });
  const url = "/api/notifications/preferences";
  await send(url, "PUT", { preferences: { pushNotificationsEnabled: true } });
  window.dispatchEvent(new Event("tkd:push-enabled"));
  const { platformPushEnabled } = await send(url, "GET");

  return platformPushEnabled
    ? "Push notifications are on for this device."
    : "This device is registered, but push is switched off in the admin settings.";
}
