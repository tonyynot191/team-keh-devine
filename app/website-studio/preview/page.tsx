import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import PreviewClient from "./PreviewClient";

async function ProtectedPreview() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return <PreviewClient />;
}

export default function WebsitePreviewPage() {
  return (
    <Suspense fallback={<p>Loading website preview...</p>}>
      <ProtectedPreview />
    </Suspense>
  );
}