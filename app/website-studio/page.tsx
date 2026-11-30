
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import StudioClient from "./StudioClient";

async function ProtectedStudio() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return <StudioClient />;
}

export default function WebsiteStudioPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading Website Studio...</p>}>
      <ProtectedStudio />
    </Suspense>
  );
}
