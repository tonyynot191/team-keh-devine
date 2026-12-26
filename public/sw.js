
const CACHE_NAME = "team-keh-devine-static-v5";
const OFFLINE_URL = "/offline.html";

// Handle notification clicks before importing Firebase.
// This prevents Firebase from overriding our navigation handler.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const link = event.notification.data?.link;

  if (
    typeof link !== "string" ||
    !link.startsWith("/") ||
    link.startsWith("//") ||
    link.includes("\\")
  ) {
    return;
  }

  const destination = new URL(link, self.location.origin);

  if (destination.origin !== self.location.origin) return;

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then(async (clients) => {
      // Someone using the mobile app stays in the mobile app.
      if (clients.some((c) => new URL(c.url).pathname.startsWith("/app"))) {
        if (link.startsWith("/events")) destination.pathname = `/app${destination.pathname}`;
        if (link === "/announcements") {
          destination.pathname = "/app/services";
          destination.search = "?section=announcements";
        }
        if (link === "/dashboard") destination.pathname = "/app/profile";
        if (link === "/dashboard/notifications") destination.pathname = "/app/notifications/settings";
      }
      for (const client of clients) {
        if ("focus" in client) {
          await client.navigate(destination.href);
          return client.focus();
        }
      }

      return self.clients.openWindow(destination.href);
    })
  );
});

// Firebase background notification support.
// If the Firebase CDN is unavailable, offline functionality
// and the rest of the service worker will continue working.
let firebaseMessaging = null;

try {
  importScripts(
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js"
  );

  importScripts(
    "https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js"
  );

  firebase.initializeApp({
    apiKey: "AIzaSyAVzhdULbyAHESo1JVaI-ktgjdU6zhZZIY",
    authDomain: "team-keh-devine.firebaseapp.com",
    projectId: "team-keh-devine",
    storageBucket: "team-keh-devine.firebasestorage.app",
    messagingSenderId: "703380323801",
    appId: "1:703380323801:web:267259d63c7fb0468badc8",
  });

  firebaseMessaging = firebase.messaging();

  firebaseMessaging.onBackgroundMessage((payload) => {
  console.log("FCM BACKGROUND MESSAGE RECEIVED:", {
    notification: payload.notification,
    data: payload.data,
  });

  if (payload.notification) {
    console.log("Firebase notification payload received.");
    return;
  }

    const title = payload.data?.title || "Team Keh & Devine";

    const options = {
      body:
        payload.data?.message ||
        "You have a new notification.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: {
        link: payload.data?.link || "/dashboard/notifications",
      },
    };

    return self.registration.showNotification(title, options);
  });

  console.log("Firebase background messaging initialized.");
} catch (error) {
  firebaseMessaging = null;

  console.warn(
    "Firebase background messaging is unavailable:",
    error
  );
}

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("team-keh-devine-") &&
              key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});


self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Never cache API requests or private application data.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/dashboard") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/register")
  ) {
    return;
  }

  // Navigation: use the network; show offline page on failure.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);

        return (
          (await cache.match(OFFLINE_URL)) ||
          new Response(
            "You are offline. Please reconnect and try again.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain",
              },
            }
          )
        );
      })
    );

    return;
  }

  // Always fetch Next.js build assets from the network.
  // Never serve stale JavaScript or CSS chunks.
  if (url.pathname.startsWith("/_next/")) {
    return;
  }

  // Cache only approved PWA icons.
  const isPwaIcon = [
    "/icon-192.png",
    "/icon-512.png",
    "/icon-maskable-512.png",
    "/apple-touch-icon.png",
  ].includes(url.pathname);

  if (!isPwaIcon) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const response = await fetch(request);

      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }

      return response;
    })
  );
});

