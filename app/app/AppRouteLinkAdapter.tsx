"use client";

import type { ReactNode, MouseEvent } from "react";
import { useRouter } from "next/navigation";

export default function AppRouteLinkAdapter({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const link = target.closest("a");

    if (!link) return;

    const href = link.getAttribute("href");

    if (!href || href.startsWith("#") || href.startsWith("http")) {
      return;
    }

    const mobileRoutes: Record<string, string> = {
      "/": "/app",
      "/contact": "/app/contact",
      "/academics": "/app/academics",
      "/events": "/app/events",
      "/freshers-hub": "/app/services?section=freshers-hub",
      "/accommodation": "/app/services?section=accommodation",
      "/announcements": "/app/services?section=announcements",
      "/dashboard": "/app/profile",
      "/admin": "/app/admin",
      "/dashboard/notifications": "/app/notifications/settings",
    };

    const destination = mobileRoutes[href];

    if (destination) {
      event.preventDefault();
      router.push(destination);
      return;
    }

    if (href.startsWith("/admin/")) {
      event.preventDefault();
      router.push(`/app${href}`);
    }
  }

  return <div onClickCapture={handleClick}>{children}</div>;
}