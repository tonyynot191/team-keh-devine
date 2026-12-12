import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { isWebsiteStudioEnabled } from "@/lib/website-studio/availability";
import StudioUnavailable from "./StudioUnavailable";
import StudioClient from "./StudioClient";

async function ProtectedStudio() {
  await connection();

  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  const enabled = await isWebsiteStudioEnabled();

  if (!enabled) {
    return <StudioUnavailable />;
  }

  return <StudioClient />;
}

export default function WebsiteStudioPage() {
  return (
    <Suspense fallback={<WebsiteLoadingSkeleton />}>
      <ProtectedStudio />
    </Suspense>
  );
}
