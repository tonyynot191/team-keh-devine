
import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { resolve } from "node:path";

const FIREBASE_APP_NAME = "team-keh-devine";

function getFirebaseAdminApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();

  if (!projectId || !serviceAccountPath) {
    throw new Error(
      "Firebase Admin configuration is missing."
    );
  }

  const existingApp = getApps().find(
    (app) => app.name === FIREBASE_APP_NAME
  );

  if (existingApp) {
    return existingApp;
  }

  return initializeApp(
    {
      credential: cert(resolve(serviceAccountPath)),
      projectId,
    },
    FIREBASE_APP_NAME
  );
}

export function getFirebaseMessaging() {
  return getMessaging(getFirebaseAdminApp());
}
