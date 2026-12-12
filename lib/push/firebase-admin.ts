import "server-only";

import {
  cert,
  getApps,
  initializeApp,
  type ServiceAccount,
} from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { resolve } from "node:path";

const FIREBASE_APP_NAME = "team-keh-devine";

function getFirebaseAdminApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const serviceAccountJson =
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();

  if (!serviceAccountJson && !serviceAccountPath) {
    throw new Error("Firebase Admin credentials are missing.");
  }

  const existingApp = getApps().find(
    (app) => app.name === FIREBASE_APP_NAME
  );

  if (existingApp) {
    return existingApp;
  }

  if (serviceAccountJson) {
    let serviceAccount: ServiceAccount & {
      project_id?: string;
    };

    try {
      serviceAccount = JSON.parse(serviceAccountJson);
    } catch {
      throw new Error(
        "Firebase service account JSON is invalid."
      );
    }

    if (
      projectId &&
      serviceAccount.project_id &&
      projectId !== serviceAccount.project_id
    ) {
      throw new Error(
        "Firebase project ID does not match the service account."
      );
    }

    return initializeApp(
      {
        credential: cert(serviceAccount),
        projectId: projectId || serviceAccount.project_id,
      },
      FIREBASE_APP_NAME
    );
  }

  if (!projectId || !serviceAccountPath) {
    throw new Error(
      "Firebase Admin project ID or service account path is missing."
    );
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
