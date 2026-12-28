
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import NotificationBell from "@/app/components/NotificationBell";

const mainLinks = [
  { name: "Freshers' Hub", href: "/freshers-hub" },
  { name: "Academic Hub", href: "/academics" },
  { name: "Accommodation", href: "/accommodation" },
  { name: "Business Ads", href: "/advertising" },
];

const moreLinks = [
  { name: "Website Studio", href: "/website-studio" },
  { name: "Events & Tickets", href: "/events" },
  { name: "Announcements", href: "/announcements" },
  { name: "Returning Students", href: "/returning-students" },
];

export default function SiteHeader() {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

useEffect(() => {
  const checkDisplayMode = () => {
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsStandalone(installed);
  };

  checkDisplayMode();
}, []);

  // Close menus whenever the visitor changes pages.
  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  const isActive = (href: string) => pathname === href;

  const desktopLinkStyle = (href: string) =>
    `whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
      isActive(href)
        ? "bg-blue-50 text-[#10264A]"
        : "text-slate-600 hover:bg-slate-50 hover:text-blue-900"
    }`;

  const mobileLinkStyle = (href: string) =>
    `block rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 ${
      isActive(href)
        ? "bg-blue-50 text-[#10264A]"
        : "text-slate-700 hover:bg-slate-50 hover:text-blue-900"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">

      {/* MAIN HEADER */}
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[82px] sm:px-6 lg:px-8">

        {/* BRAND LOGO - CLICK TO GO HOME */}
        <Link
          href="/"
          className="group flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3"
          aria-label="Team Keh and Devine homepage"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center transition duration-300 group-hover:scale-105 sm:h-12 sm:w-12">
            <Image
              src="/team-keh-devine-logo-navy.png"
              alt="Team Keh & Devine"
              width={48}
              height={48}
              className="h-full w-full object-contain dark:hidden"
            />
            <Image
              src="/team-keh-devine-logo-white.png"
              alt="Team Keh & Devine"
              width={48}
              height={48}
              className="hidden h-full w-full object-contain dark:block"
            />
          </div>
          <div className="min-w-0">
            <p className="whitespace-nowrap text-[13px] font-black tracking-tight text-[#10264A] sm:text-[15px]">
              TEAM KEH <span className="text-blue-700">& DEVINE</span>
            </p>

            <p className="mt-0.5 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[1.4px] text-slate-500 sm:text-[10px] sm:tracking-[1.7px]">
              Student Services Hub
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav
          aria-label="Main navigation"
          className={`hidden items-center justify-center gap-0.5 ${
  isStandalone ? "" : "lg:flex"
}`}
        >
          {mainLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={desktopLinkStyle(link.href)}
            >
              {link.name}
            </Link>
          ))}

          {/* MORE DROPDOWN */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen(!moreOpen)}
              aria-expanded={moreOpen}
              aria-haspopup="true"
              className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-all duration-200 ${
                moreOpen
                  ? "bg-blue-50 text-[#10264A]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-blue-900"
              }`}
            >
              More

              <svg
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  moreOpen ? "rotate-180" : ""
                }`}
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m5 7.5 5 5 5-5" />
              </svg>
            </button>

            {moreOpen && (
              <div className="absolute right-0 top-full mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                <p className="px-4 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[1.5px] text-slate-400">
                  More Services
                </p>

                {moreLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`block rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      isActive(link.href)
                        ? "bg-blue-50 text-[#10264A]"
                        : "text-slate-600 hover:bg-slate-50 hover:text-blue-900"
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* DESKTOP CONTACT BUTTON */}
        <Link
          href="/contact"
          className={`hidden shrink-0 items-center gap-2 rounded-xl bg-[#10264A] px-4 py-3 text-[13px] font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-900 hover:shadow-lg ${
  isStandalone ? "" : "lg:inline-flex"
}`}
        >
          Contact Us

          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 15 15 5M6 5h9v9" />
          </svg>
        </Link>
        {/* NOTIFICATION BELL */}
       <NotificationBell />
        {/* TABLET AND MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={mobileOpen}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#10264A] shadow-sm transition hover:border-blue-200 hover:bg-blue-50 ${
  isStandalone ? "" : "lg:hidden"
}`}
        >
          {mobileOpen ? (
  <svg
    className="h-6 w-6"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="m18 6-12 12M6 6l12 12" />
  </svg>
) : isStandalone ? (
  <svg
    className="h-6 w-6"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="12" cy="5" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="12" cy="19" r="1.8" />
  </svg>
) : (
  <svg
    className="h-6 w-6"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)}
        </button>
      </div>

      {/* TABLET AND MOBILE NAVIGATION PANEL */}
      {mobileOpen && (
        <div
  className={`border-t border-slate-100 bg-white shadow-xl ${
    isStandalone ? "" : "lg:hidden"
  }`}
>
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-5 pb-6 pt-4 sm:px-8"
          >
            <p className="mb-2 px-4 text-[10px] font-bold uppercase tracking-[1.8px] text-slate-400">
              Explore Team Keh & Devine
            </p>

            {mainLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={mobileLinkStyle(link.href)}
              >
                {link.name}
              </Link>
            ))}

            <div className="my-2 border-t border-slate-100" />

            {moreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={mobileLinkStyle(link.href)}
              >
                {link.name}
              </Link>
            ))}

            <Link
              href="/contact"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#10264A] px-5 py-4 text-sm font-bold text-white shadow-md transition hover:bg-blue-900"
            >
              Contact Us
              <span aria-hidden="true">↗</span>
            </Link>

            <p className="mt-4 text-center text-xs text-slate-400">
              Everything Students Need, In One Place.
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}
