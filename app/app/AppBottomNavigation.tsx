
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

  // Verify authentication on route changes without hiding
  // the navigation while the request is running.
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
  }, [mounted, pathname]);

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
                <Icon size={21} strokeWidth={active ? 2.5 : 1.8} />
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
