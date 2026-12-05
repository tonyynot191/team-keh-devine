"use client";

import { usePathname } from "next/navigation";
import SiteFooter from "./SiteFooter";

export default function SiteFooterVisibility() {
  const pathname = usePathname();

  if (!pathname || pathname === "/app" || pathname.startsWith("/app/")) {
    return null;
  }

  return <SiteFooter />;
}
