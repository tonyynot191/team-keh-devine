"use client";

import { Suspense, useEffect, useState } from "react";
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

function AppBottomNavigationContent() {
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [checked, setChecked] = useState(false);
  const [guestHome, setGuestHome] = useState(false);

  const isAuthenticationPage =
    pathname === "/app/login" || pathname === "/app/register";

  const isAdminPage =
    pathname === "/app/admin" || pathname.startsWith("/app/admin/");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (pathname !== "/app") {
      setGuestHome(false);
      return;
    }

    const checkGuestHome = () => {
      setGuestHome(
        Boolean(document.querySelector('[data-guest-home="true"]')),
      );
    };

    checkGuestHome();

    const observer = new MutationObserver(checkGuestHome);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!mounted) return;

    let active = true;

    async function checkAuthentication() {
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
  }, [mounted, isAuthenticationPage]);

  if (
    !mounted ||
    !checked ||
    !authenticated ||
    isAuthenticationPage ||
    isAdminPage ||
    (pathname === "/app" && guestHome)
  ) {
    return null;
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-lg">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;

          const active =
            pathname === item.href ||
            (item.href !== "/app" &&
              pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-medium transition ${
                active
                  ? "text-blue-900"
                  : "text-gray-500 hover:text-blue-800"
              }`}
            >
              <Icon size={21} strokeWidth={active ? 2.5 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function AppBottomNavigation() {
  return (
    <Suspense fallback={null}>
      <AppBottomNavigationContent />
    </Suspense>
  );
}