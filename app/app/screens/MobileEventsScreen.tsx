import EventsPage from "../../events/page";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";

export default function MobileEventsPage() {
  return (
    <AppRouteLinkAdapter>
      <EventsPage basePath="/app/events" />
    </AppRouteLinkAdapter>
  );
}
