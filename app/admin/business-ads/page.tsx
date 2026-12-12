import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth/permissions";
import BusinessAdsAdminClient from "./BusinessAdsAdminClient";

async function AdminBusinessAdsContent() {
  await connection();

  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <BusinessAdsAdminClient />;
}

export default function AdminBusinessAdsPage() {
  return (
    <Suspense
      fallback={<WebsiteLoadingSkeleton />}
    >
      <AdminBusinessAdsContent />
    </Suspense>
  );
}
