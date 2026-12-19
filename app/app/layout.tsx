import type { ReactNode } from "react";
import AppThemeProvider from "./AppThemeProvider";
import AppSwipeNavigation from "./AppSwipeNavigation";

export default function MobileAppLayout({
  children,
  home,
  academics,
  events,
  services,
  profile,
}: {
  children: ReactNode;
  home: ReactNode;
  academics: ReactNode;
  events: ReactNode;
  services: ReactNode;
  profile: ReactNode;
}) {
  return (
    <AppThemeProvider>
      <div
        className="app-theme-root min-h-screen bg-slate-50"
        data-app-shell="true"
      >
        <AppSwipeNavigation
          home={home}
          academics={academics}
          events={events}
          services={services}
          profile={profile}
        >
          <div data-app-page-content="true">
            {children}
          </div>
        </AppSwipeNavigation>
      </div>
    </AppThemeProvider>
  );
}
