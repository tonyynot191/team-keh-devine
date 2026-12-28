import { redirect } from "next/navigation";
import { getAuthenticatedAppUser } from "@/lib/auth/permissions";
import AcademicResourcesAdmin from "@/app/admin/academics/AcademicResourcesAdmin";

export const metadata = {
  title: "Academic Management | Team Keh & Devine",
};

export default async function MobileAcademicManagementPage() {
  const user = await getAuthenticatedAppUser();

  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/app");

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b bg-white px-4 py-4">
        <h1 className="text-xl font-bold text-slate-900">
          Academic Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage learning resources for the website and mobile app.
        </p>
      </header>
      <div className="px-4 py-5">
        <AcademicResourcesAdmin />
      </div>
    </main>
  );
}
