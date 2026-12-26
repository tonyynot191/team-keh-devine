"use client";

import {
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";

import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging";

let messagingPromise: Promise<Messaging | null> | null = null;

function getFirebaseWebApp(): FirebaseApp {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  if (
    !config.apiKey ||
    !config.authDomain ||
    !config.projectId ||
    !config.messagingSenderId ||
    !config.appId
  ) {
    throw new Error("Firebase browser configuration is incomplete.");
  }

  const existingApp = getApps().find(
    (app) => app.name === "[DEFAULT]"
  );

  if (existingApp) {
    const checks = [
      "apiKey",
      "projectId",
      "appId",
      "messagingSenderId",
      "authDomain",
    ] as const;

    const mismatches = checks.filter(
      (key) => existingApp.options[key] !== config[key]
    );

    if (mismatches.length > 0) {
      throw new Error(
        `Firebase default app configuration mismatch: ${mismatches.join(", ")}`
      );
    }

    return existingApp;
  }

  return initializeApp(config);
}

export async function getBrowserMessaging(): Promise<Messaging | null> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator)
  ) {
    return null;
  }

  if (!messagingPromise) {
    messagingPromise = (async () => {
      const supported = await isSupported();

      if (!supported) {
        return null;
      }

      return getMessaging(getFirebaseWebApp());
    })().catch((error) => {
      messagingPromise = null;
      throw error;
    });
  }

  return messagingPromise;
}

export async function registerBrowserForPush(
  registration: ServiceWorkerRegistration
): Promise<string> {
  if (typeof window === "undefined") {
    throw new Error("Firebase browser registration is unavailable.");
  }

  if (!("Notification" in window)) {
    throw new Error("This browser does not support notifications.");
  }

  if (Notification.permission !== "granted") {
    throw new Error("Browser notification permission has not been granted.");
  }

  if (!(registration instanceof ServiceWorkerRegistration)) {
    throw new Error("A valid service worker registration is required.");
  }

  const vapidKey =
    process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim();

  if (!vapidKey) {
    throw new Error("Firebase Web Push VAPID key is missing.");
  }

  const messaging = await getBrowserMessaging();

  if (!messaging) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  if (process.env.NODE_ENV !== "production") console.log("FCM SERVICE WORKER DIAGNOSTIC:", {
    registrationExists: !!registration,
    validRegistration:
      registration instanceof ServiceWorkerRegistration,
    scope: registration.scope,
    activeWorker: registration.active?.scriptURL,
    workerState: registration.active?.state,
  });

  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });

  if (
    typeof token !== "string" ||
    token.length < 20 ||
    token.length > 4096
  ) {
    throw new Error("Firebase returned an invalid registration token.");
  }

  return token;
}

export async function listenForForegroundMessages(
  callback: (payload: MessagePayload) => void
): Promise<(() => void) | null> {
  const messaging = await getBrowserMessaging();

  if (!messaging) {
    return null;
  }

  return onMessage(messaging, callback);
}
