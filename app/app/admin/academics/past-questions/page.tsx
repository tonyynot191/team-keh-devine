import { redirect } from "next/navigation";
import { getAuthenticatedAppUser } from "@/lib/auth/permissions";
import AcademicResourcesAdmin from "@/app/admin/academics/AcademicResourcesAdmin";

export const metadata = {
  title: "Past Questions Management | Team Keh & Devine",
};

export default async function MobilePastQuestionsManagementPage() {
  const user = await getAuthenticatedAppUser();

  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/app");

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b bg-white px-4 py-4">
        <h1 className="text-xl font-bold text-slate-900">
          Past Questions Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create, organise, publish and maintain past-question resources.
        </p>
      </header>
      <div className="space-y-4 px-4 py-5">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Premium entries remain locked in the student library. Protected file
          delivery and payment processing are not enabled. Do not add private
          or paid-only file URLs.
        </div>
        <AcademicResourcesAdmin fixedCategory="PAST_QUESTION" />
      </div>
    </main>
  );
}
