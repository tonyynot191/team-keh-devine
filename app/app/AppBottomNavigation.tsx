"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  BookOpen,
  CalendarCheck,
  Compass,
  UserRound,
} from "lucide-react";

const items = [
  { label: "Home", icon: Home, href: "/app" },
  { label: "Academics", icon: BookOpen, href: "/app/academics" },
  { label: "Events", icon: CalendarCheck, href: "/app/events" },
  { label: "Services", icon: Compass, href: "/app/services" },
  { label: "Profile", icon: UserRound, href: "/app/profile" },
];

export default function AppBottomNavigation() {
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    let active = true;

    async function checkAuthentication() {
      setChecked(false);

      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!active) return;

        if (!response.ok) {
          setAuthenticated(false);
          return;
        }

        const result = await response.json();

        if (active) {
          setAuthenticated(Boolean(result.success && result.user));
        }
      } catch {
        if (active) setAuthenticated(false);
      } finally {
        if (active) setChecked(true);
      }
    }

    void checkAuthentication();

    return () => {
      active = false;
    };
  }, [pathname, mounted]);

  const isAuthenticationPage =
    pathname === "/app/login" ||
    pathname === "/app/register";

  const isAdminPage =
    pathname === "/app/admin" ||
    pathname.startsWith("/app/admin/");

  if (
    !mounted ||
    !checked ||
    !authenticated ||
    isAuthenticationPage ||
    isAdminPage
  ) {
    return null;
  }

  return (
    <nav
      aria-label="App navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur"
    >
      <div className="mx-auto grid h-[68px] max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;

          const active =
            item.href === "/app"
              ? pathname === "/app"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                active
                  ? "text-blue-950"
                  : "text-slate-500 hover:text-blue-800"
              }`}
            >
              <Icon size={21} strokeWidth={active ? 2.5 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}