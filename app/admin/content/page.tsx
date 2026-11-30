import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/permissions";
import ContentClient from "./ContentClient";

async function ContentPageAccess() {
  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <ContentClient />;
}

export default function AdminContentPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">
            Loading Content Management...
          </p>
        </main>
      }
    >
      <ContentPageAccess />
    </Suspense>
  );
}