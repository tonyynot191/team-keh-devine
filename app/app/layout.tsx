import type { ReactNode } from "react";
import AppBottomNavigation from "./AppBottomNavigation";
import AppThemeProvider from "./AppThemeProvider";

export default function MobileAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AppThemeProvider>
      <div
        className="app-theme-root min-h-screen bg-slate-50"
        data-app-shell="true"
      >
        <div data-app-page-content="true">
          {children}
        </div>

        <AppBottomNavigation />
      </div>
    </AppThemeProvider>
  );
}