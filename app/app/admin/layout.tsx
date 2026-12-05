import type { ReactNode } from "react";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";

export default function MobileAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AppRouteLinkAdapter>
      <main className="min-h-screen w-full min-w-0 overflow-x-hidden pb-6">
        {children}
      </main>
    </AppRouteLinkAdapter>
  );
}
