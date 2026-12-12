
import { redirect } from "next/navigation";
import Link from "next/link";
import { verifySession } from "@/lib/auth/session";
import { db } from "@/src/prisma/db";
import NotificationPreferences from "./NotificationPreferences";
import { Suspense } from "react";
import { connection } from "next/server";
import NotificationDeviceManager from "./NotificationDeviceManager";

async function NotificationPreferencesContent() {
  await connection();

  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (!user || !user.isActive) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-8 mt-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            Account Settings
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Notification Preferences
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            Manage how Team Keh & Devine communicates with you.
            Your preferences are linked to your account.
          </p>
        </div>

        <NotificationPreferences />

<NotificationDeviceManager />
      </div>
    </main>
  );
}
export default function NotificationPreferencesPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading notification preferences...
          </div>
        </main>
      }
    >
      <NotificationPreferencesContent />
    </Suspense>
  );
}