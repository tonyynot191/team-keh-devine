import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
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
      fallback={<WebsiteLoadingSkeleton />}
    >
      <ContentPageAccess />
    </Suspense>
  );
}