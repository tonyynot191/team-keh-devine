import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import EditorClient from "./EditorClient";

async function ProtectedEditor() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  return <EditorClient />;
}

export default function WebsiteEditorPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading Website Editor...</p>}>
      <ProtectedEditor />
    </Suspense>
  );
}