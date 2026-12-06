import EventDetailsPage from "../../../events/[id]/page";

export default function MobileEventDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <EventDetailsPage params={params} basePath="/app/events" />;
}
