import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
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
      fallback={<WebsiteLoadingSkeleton />}
    >
      <WebsitesContent />
    </Suspense>
  );
}
