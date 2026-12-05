"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let cancelled = false;

    async function registerServiceWorker() {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        if (cancelled) return;

        console.log(
          "Team Keh & Devine service worker registered:",
          registration.scope
        );

        await registration.update();

        if (!cancelled) {
          console.log("Checked for the latest app version.");
        }
      } catch (error) {
        console.error(
          "Service worker registration or update failed:",
          error
        );
      }
    }

    void registerServiceWorker();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}