// Sends website links to their mobile app pages.
export function appLink(link: string) {
  if (link.startsWith("/events")) return `/app${link}`;
  if (link === "/announcements") return "/app/services?section=announcements";
  if (link === "/dashboard") return "/app/profile";
  if (link === "/dashboard/notifications") return "/app/notifications/settings";
  return link;
}
