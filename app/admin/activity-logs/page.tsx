import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth/permissions";
import ActivityLogsClient from "./ActivityLogsClient";

async function ActivityLogsContent() {
  await connection();

  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return <ActivityLogsClient />;
}

export default function ActivityLogsPage() {
  return (
    <Suspense
      fallback={<WebsiteLoadingSkeleton />}
    >
      <ActivityLogsContent />
    </Suspense>
  );
}
