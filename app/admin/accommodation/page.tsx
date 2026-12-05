import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth/permissions";
import AccommodationAdminClient from "./AccommodationAdminClient";

async function AdminAccommodationContent() {
  await connection();

  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <AccommodationAdminClient />;
}

export default function AdminAccommodationPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-6">
          <p className="text-sm text-slate-600">
            Loading accommodation management...
          </p>
        </main>
      }
    >
      <AdminAccommodationContent />
    </Suspense>
  );
}
