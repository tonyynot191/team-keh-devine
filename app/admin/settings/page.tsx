import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/permissions";
import SettingsClient from "./SettingsClient";

async function SettingsContent() {
  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Team Keh & Devine
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Platform Settings
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Configure and manage your platform preferences
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Administration
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <SettingsClient />
      </div>
    </main>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">
            Loading platform settings...
          </p>
        </main>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}