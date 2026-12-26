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
import { useAppSwipeNavigation } from "./AppSwipeNavigationContext";
import { openTab } from "./openTab";

const items = [
  { label: "Home", icon: Home, href: "/app" },
  { label: "Academics", icon: BookOpen, href: "/app/academics" },
  { label: "Events", icon: CalendarCheck, href: "/app/events" },
  { label: "Services", icon: Compass, href: "/app/services" },
  { label: "Profile", icon: UserRound, href: "/app/profile" },
];

function AppBottomNavigationContent() {
  const pathname = usePathname();
  const { progress, isDragging } = useAppSwipeNavigation();

  const [mounted, setMounted] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [checked, setChecked] = useState(false);
  const [userInitial, setUserInitial] = useState("S");
  const [userImageUrl, setUserImageUrl] = useState<string | null>(null);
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

  // A new profile picture shows here straight away.
  useEffect(() => {
    const update = (event: Event) =>
      setUserImageUrl((event as CustomEvent<string | null>).detail ?? null);
    window.addEventListener("tkd:profile-updated", update);
    return () => window.removeEventListener("tkd:profile-updated", update);
  }, []);

  // Re-check the session when leaving the tabs, not on every tab switch.
  const authKey = items.some((item) => item.href === pathname) ? "tabs" : pathname;

  useEffect(() => {
    if (!mounted) return;

    let active = true;

    async function checkAuthentication() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
          headers: {
            "X-Team-Keh-Client": "app",
          },
        });

        if (!active) return;

        if (!response.ok) {
          setAuthenticated(false);
          setUserImageUrl(null);
          return;
        }

        const result = await response.json();

        if (!active) return;

        const isLoggedIn = Boolean(result.success && result.user);

        setAuthenticated(isLoggedIn);

        if (isLoggedIn) {
          const fullName =
            typeof result.user?.name === "string"
              ? result.user.name.trim()
              : "";

          const username =
            typeof result.user?.username === "string"
              ? result.user.username.trim()
              : "";

          const firstName = (fullName || username || "Student")
            .split(/\s+/)[0];

          setUserInitial(firstName.charAt(0).toUpperCase() || "S");

          setUserImageUrl(
            typeof result.user?.profileImageUrl === "string"
              ? result.user.profileImageUrl
              : null,
          );
        } else {
          setUserImageUrl(null);
        }
      } catch {
        if (active) {
          setAuthenticated(false);
          setUserImageUrl(null);
        }
      } finally {
        if (active) setChecked(true);
      }
    }

    void checkAuthentication();

    return () => {
      active = false;
    };
  }, [mounted, authKey]);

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
    <nav
      data-app-bottom-nav="true"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-lg"
    >
      <div className="relative mx-auto grid max-w-xl grid-cols-5">
        {items.map((item, index) => {
          const Icon = item.icon;

          const routeActive =
            pathname === item.href ||
            (item.href !== "/app" &&
              pathname.startsWith(`${item.href}/`));

          const distance =
            progress === null
              ? routeActive ? 0 : 1
              : Math.abs(progress - index);

          const strength = Math.max(0, Math.min(1, 1 - distance));

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={(event) => {
                // Signed-in tab to tab: no server round trip.
                if (authKey !== "tabs") return;
                event.preventDefault();
                openTab(item.href);
              }}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-xs ${
                strength > 0.5 ? "text-blue-900" : "text-gray-500"
              }`}
              style={{
                color: isDragging
                  ? `color-mix(in srgb, var(--color-blue-900) ${strength * 100}%, var(--color-gray-500))`
                  : undefined,
                fontWeight: strength > 0.5 ? 700 : 400,
              }}
            >
              {item.label === "Profile" ? (
                <span
                  aria-label="Profile avatar"
                  className="flex h-[21px] w-[21px] min-h-[21px] min-w-[21px] shrink-0 aspect-square box-border items-center justify-center overflow-hidden rounded-full border border-current text-[11px] font-bold leading-none"
                >
                  {userImageUrl ? (
                    <img
                      src={userImageUrl}
                      alt=""
                      className="rounded-full object-cover"
                      style={{
                        width: "21px",
                        height: "21px",
                        minWidth: "21px",
                        maxWidth: "21px",
                        minHeight: "21px",
                        maxHeight: "21px",
                        display: "block",
                      }}
                    />
                  ) : (
                    userInitial
                  )}
                </span>
              ) : (
                <Icon
                  size={21}
                  strokeWidth={1.8 + strength * 0.7}
                />
              )}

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


