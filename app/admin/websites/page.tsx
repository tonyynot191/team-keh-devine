import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/permissions";
import WebsitesClient from "./WebsitesClient";

async function WebsitesContent() {
  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <WebsitesClient />;
}

export default function AdminWebsitesPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">
            Loading Website Management...
          </p>
        </main>
      }
    >
      <WebsitesContent />
    </Suspense>
  );
}
