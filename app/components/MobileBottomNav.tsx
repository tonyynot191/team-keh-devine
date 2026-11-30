"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const tabs = [
  {
    label: "Home",
    href: "/",
    icon: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />,
  },
  {
    label: "Academics",
    href: "/academics",
    icon: (
      <>
        <path d="m2 10 10-5 10 5-10 5z" />
        <path d="M6 12v5c3 2 9 2 12 0v-5" />
        <path d="M22 10v6" />
      </>
    ),
  },
  {
    label: "Events",
    href: "/events",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    ),
  },
  {
    label: "Services",
    href: "/freshers-hub",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
  },
  {
    label: "Profile",
    href: "/dashboard",
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2z" />
      </>
    ),
  },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standaloneQuery = window.matchMedia(
      "(display-mode: standalone)"
    );

    const checkDisplayMode = () => {
      const installed =
        standaloneQuery.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone ===
          true;

      setIsStandalone(installed);

      document.body.style.paddingBottom = installed
        ? "calc(68px + env(safe-area-inset-bottom))"
        : "";
    };

    checkDisplayMode();

    standaloneQuery.addEventListener("change", checkDisplayMode);
    window.addEventListener("resize", checkDisplayMode);

    return () => {
      standaloneQuery.removeEventListener("change", checkDisplayMode);
      window.removeEventListener("resize", checkDisplayMode);
      document.body.style.paddingBottom = "";
    };
  }, []);

  if (!isStandalone) return null;

  return (
    <nav
      aria-label="App bottom navigation"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="mx-auto grid h-[68px] max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href ||
                pathname.startsWith(`${tab.href}/`);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 transition ${
                active
                  ? "text-[#10264A]"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-[22px] w-[22px] ${
                  active ? "scale-110" : ""
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </svg>

              <span
                className={`text-[10px] ${
                  active ? "font-bold" : "font-medium"
                }`}
              >
                {tab.label}
              </span>

              {active && (
                <span className="absolute top-0 h-[2px] w-8 rounded-full bg-[#10264A]" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}