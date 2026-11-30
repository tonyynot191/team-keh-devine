import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/permissions";
import AttendeesClient from "./AttendeesClient";

async function AttendeesContent() {
  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <AttendeesClient />;
}

export default function AttendeesPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">Loading attendee management...</p>
        </main>
      }
    >
      <AttendeesContent />
    </Suspense>
  );
}