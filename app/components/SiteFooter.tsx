
"use client";

import ThemeSelect from "./ThemeSelect";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "Freshers' Hub", href: "/freshers-hub" },
  { label: "Returning Students", href: "/returning-students" },
  { label: "Accommodation", href: "/accommodation" },
  { label: "Business Advertising", href: "/advertising" },
  { label: "Events & Tickets", href: "/events" },
  { label: "Announcements", href: "/announcements" },
  { label: "Contact & Support", href: "/contact" },
];

export default function SiteFooter() {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkDisplayMode = () => {
      const installed =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone ===
          true;

      setIsStandalone(installed);
    };

    checkDisplayMode();
  }, []);

  if (isStandalone) return null;

  return (
    <footer className="bg-[#0B2045] text-white">
      <div className="mx-auto max-w-7xl px-6 pb-10 pt-16 sm:px-8">
        <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/team-keh-devine-logo-white.png"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 object-contain"
              />
              <span className="text-xl font-extrabold tracking-tight">
                Team Keh & Devine
              </span>
            </Link>

            <p className="mt-6 max-w-md text-sm leading-7 text-blue-100/70">
              A student-focused platform connecting FUTMinna students
              with useful academic resources, accommodation, businesses,
              events and important university information.
            </p>

            <p className="mt-5 text-sm font-semibold text-blue-200">
              Everything Students Need, In One Place.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-white">
              Explore
            </h3>

            <div className="mt-6 space-y-3">
              {footerLinks.slice(0, 4).map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block text-sm text-blue-100/70 transition hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-white">
              More Information
            </h3>

            <div className="mt-6 space-y-3">
              {footerLinks.slice(4).map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block text-sm text-blue-100/70 transition hover:text-white"
                >
                  {link.label}
                </Link>
              ))}

              <a
                href="https://www.futminna.edu.ng/"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-blue-100/70 transition hover:text-white"
              >
                Official FUTMinna Website ↗
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-8 text-xs text-blue-100/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Team Keh & Devine. All rights reserved.</p>
          <ThemeSelect />
          <p>Built to make student life easier.</p>
        </div>
      </div>
    </footer>
  );
}
