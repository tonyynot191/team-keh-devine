import type { ReactNode } from "react";
import AppBottomNavigation from "./AppBottomNavigation";

export default function MobileAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className="min-h-screen bg-slate-50"
      data-app-shell="true"
    >
      {children}
      <AppBottomNavigation />
    </div>
  );
}