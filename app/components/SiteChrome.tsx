"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import SiteHeader from "./SiteHeader";

export default function SiteChrome() {
  const pathname = usePathname();

  if (!pathname || pathname === "/app" || pathname.startsWith("/app/")) {
    return null;
  }

  return (
    <Suspense
      fallback={
        <div className="h-[76px] border-b border-slate-200 bg-white sm:h-[82px]" />
      }
    >
      <SiteHeader />
    </Suspense>
  );
}
