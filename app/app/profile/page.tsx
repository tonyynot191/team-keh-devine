import DashboardPage from "../../dashboard/page";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";

export default function MobileProfilePage() {
  return (
    <AppRouteLinkAdapter>
      <DashboardPage
        loginPath="/app/login"
        showLoadingFallback={false}
        showMobileSettingsLink
        sessionPlatform="APP"
      />
    </AppRouteLinkAdapter>
  );
}