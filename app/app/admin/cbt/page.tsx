import { redirect } from "next/navigation";
import { getAuthenticatedAppUser } from "@/lib/auth/permissions";
import CBTAdminClient from "@/app/admin/cbt/CBTAdminClient";

export const metadata = {
  title: "CBT Management | Team Keh & Devine",
};

export default async function MobileCBTAdminPage() {
  const user = await getAuthenticatedAppUser();

  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/app");

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white px-4 py-4">
        <h1 className="text-xl font-bold text-slate-900">CBT Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage CBT questions, exams and student access.
        </p>
      </header>
      <CBTAdminClient />
    </main>
  );
}
