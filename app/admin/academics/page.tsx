import { redirect } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/permissions";
import AcademicResourcesAdmin from "./AcademicResourcesAdmin";



export default async function AcademicManagementPage() {
  const access = await requireRole(["ADMIN"]);
  if (!access.authorized) redirect(access.status === 401 ? "/login" : "/dashboard");
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Team Keh & Devine</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Academic Management</h1><p className="mt-1 text-sm text-slate-500">Manage learning resources for the website and mobile app.</p></div>
          <Link href="/admin" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Back to Admin</Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-5 px-5 py-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><h2 className="text-lg font-bold text-slate-900">Past Questions Management</h2><p className="mt-1 text-sm text-slate-600">Manage past-question resources separately from lecture materials and study guides.</p></div>
            <Link href="/admin/academics/past-questions" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Manage Past Questions</Link>
          </div>
        </section>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          Premium records are hidden from the student API, but private file delivery is not enabled yet. Do not attach confidential or paid-only files until Phase 2 implements protected storage. Payment processing is also deferred.
        </div>
        <AcademicResourcesAdmin />
      </div>
    </main>
  );
}
