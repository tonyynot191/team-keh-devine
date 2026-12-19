"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyTheme, watchTheme } from "./theme";

function Sync() {
  const pathname = usePathname();
  useEffect(watchTheme, []);
  useEffect(applyTheme, [pathname]);
  return null;
}

export default function ThemeSync() {
  return (
    <Suspense fallback={null}>
      <Sync />
    </Suspense>
  );
}
