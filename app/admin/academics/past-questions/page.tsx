import { redirect } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/permissions";
import AcademicResourcesAdmin from "../AcademicResourcesAdmin";

export default async function PastQuestionsManagementPage() {
  const access = await requireRole(["ADMIN"]);
  if (!access.authorized) redirect(access.status === 401 ? "/login" : "/dashboard");

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700">Team Keh &amp; Devine</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Past Questions Management</h1>
            <p className="mt-1 text-sm text-slate-500">Create, organise, publish, archive and maintain past-question resources.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/academics" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Academic Management</Link>
            <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Back to Admin</Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-5 px-5 py-8">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Premium entries remain locked in the student library, but protected file delivery and payment processing are not enabled. Do not add private or paid-only file URLs.
        </div>
        <AcademicResourcesAdmin fixedCategory="PAST_QUESTION" />
      </div>
    </main>
  );
}
