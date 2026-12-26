"use client";

import { useEffect } from "react";

// Shows pushes that arrive while the site is open and refreshes the bell.
export default function PushListener() {
  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;

    async function start() {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const { listenForForegroundMessages } = await import("@/lib/push/firebase-client");
      const unsubscribe = await listenForForegroundMessages(({ data }) => {
        window.dispatchEvent(new Event("tkd:push"));
        void navigator.serviceWorker.ready.then((registration) =>
          registration.showNotification(data?.title || "Team Keh & Devine", {
            body: data?.message,
            icon: "/icon-192.png",
            data: { link: data?.link || "/dashboard/notifications" },
          })
        );
      });
      if (cancelled) unsubscribe?.();
      else stop = unsubscribe;
    }

    const run = () => void start().catch((error) => console.warn("Push listener unavailable:", error));
    run();
    window.addEventListener("tkd:push-enabled", run);

    return () => {
      cancelled = true;
      stop?.();
      window.removeEventListener("tkd:push-enabled", run);
    };
  }, []);

  return null;
}
