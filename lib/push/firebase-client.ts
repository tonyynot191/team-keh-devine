
"use client";

import {
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";

import {
  getMessaging,
  isSupported,
  register,
  onRegistered,
  onMessage,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging";

import {
  getInstallations,
  getId,
  getToken as getInstallationsAuthToken,
} from "firebase/installations";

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

  return existingApp || initializeApp(config);
}

export async function getBrowserMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (!("serviceWorker" in navigator)) {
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

export async function diagnoseFirebaseInstallations() {
  try {
    const messaging = await getBrowserMessaging();

    if (!messaging) {
      return {
        success: false,
        stage: "messaging",
        message: "Firebase Messaging is unavailable.",
      };
    }

    const installations = getInstallations(messaging.app);

    await getId(installations);

    console.info("Firebase Installation ID: SUCCESS");

    await getInstallationsAuthToken(installations);

    console.info("Firebase Installation Auth Token: SUCCESS");

    return {
      success: true,
      message: "Both Firebase Installation checks succeeded.",
    };
  } catch (error) {
    const firebaseError = error as {
      code?: string;
      message?: string;
    };

    console.error("Firebase Installation diagnostic:", {
      code: firebaseError.code ?? "unknown",
      message: firebaseError.message ?? "Unknown error",
    });

    return {
      success: false,
      code: firebaseError.code ?? "unknown",
      message: firebaseError.message ?? "Unknown error",
    };
  }
}

export async function getBrowserFcmFid(
  registration: ServiceWorkerRegistration
): Promise<string> {
  if (typeof window === "undefined") {
    throw new Error("Firebase browser registration is unavailable.");
  }

  if (!("Notification" in window)) {
    throw new Error(
      "This browser does not support notifications."
    );
  }

  if (Notification.permission !== "granted") {
    throw new Error(
      "Browser notification permission has not been granted."
    );
  }

  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

  if (!vapidKey) {
    throw new Error("Firebase Web Push VAPID key is missing.");
  }

  const messaging = await getBrowserMessaging();

  if (!messaging) {
    throw new Error(
      "Push notifications are not supported by this browser."
    );
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    let unsubscribe: (() => void) | null = null;

    const timeout = setTimeout(() => {
      finish(
        new Error(
          "Firebase registration timed out. Please try again."
        )
      );
    }, 20000);

    function finish(error?: Error, fid?: string) {
      if (settled) {
        return;
      }

      settled = true;

      clearTimeout(timeout);
      unsubscribe?.();

      if (error) {
        reject(error);
        return;
      }

      if (!fid) {
        reject(
          new Error("Firebase did not provide an Installation ID.")
        );
        return;
      }

      resolve(fid);
    }

    try {
      // Subscribe before registering so we do not miss the FID callback.
      unsubscribe = onRegistered(messaging, (registeredFid) => {
        const fid =
          typeof registeredFid === "string"
            ? registeredFid.trim()
            : "";

        if (!fid || fid.length > 256) {
          finish(
            new Error("Firebase returned an invalid Installation ID.")
          );
          return;
        }

        finish(undefined, fid);
      });

      // Establish Firebase Installation ID registration.
      void register(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      }).catch((error: unknown) => {
        finish(
          error instanceof Error
            ? error
            : new Error("Firebase browser registration failed.")
        );
      });
    } catch (error) {
      finish(
        error instanceof Error
          ? error
          : new Error("Firebase browser registration failed.")
      );
    }
  });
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
