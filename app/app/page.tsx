
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  GraduationCap,
  Megaphone,
  ArrowRight,
  Sparkles,
  RefreshCw,
} from "lucide-react";

type AppUser = {
  id: number;
  name: string | null;
  email: string;
  username: string | null;
  role: string;
};

const services = [
  {
    title: "Academic Hub",
    description: "Learning resources and academic support",
    href: "/app/academics",
    icon: BookOpen,
    color: "bg-blue-100 text-blue-800",
  },
  {
    title: "Accommodation",
    description: "Explore student housing options",
    href: "/app/services#accommodation",
    icon: Building2,
    color: "bg-amber-100 text-amber-800",
  },
  {
    title: "Business Ads",
    description: "Discover student businesses and services",
    href: "/app/services#business-ads",
    icon: BriefcaseBusiness,
    color: "bg-purple-100 text-purple-800",
  },
  {
    title: "Events & Tickets",
    description: "Find events and manage your tickets",
    href: "/app/events",
    icon: CalendarDays,
    color: "bg-pink-100 text-pink-800",
  },
  {
    title: "Freshers' Hub",
    description: "Helpful information for new students",
    href: "/app/services#freshers-hub",
    icon: GraduationCap,
    color: "bg-green-100 text-green-800",
  },
  {
    title: "Announcements",
    description: "Read important student updates",
    href: "/app/services#announcements",
    icon: Megaphone,
    color: "bg-orange-100 text-orange-800",
  },
];

export default function MobileAppHome() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function loadUser() {
    setLoading(true);
    setError(false);

    try {
      const response = await fetch("/api/auth/me", {
        cache: "no-store",
      });

      if (response.status === 401) {
        setUser(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to check your account.");
      }

      const result = await response.json();
      setUser(result.success ? result.user : null);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUser();
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-xl font-black text-blue-950">
            TK
          </div>
          <p className="text-sm text-slate-300">
            Preparing your experience...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Connection problem
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            We could not check your account. Please try again.
          </p>
          <button
            onClick={() => void loadUser()}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-5 py-3 font-semibold text-white"
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col overflow-hidden bg-slate-950 text-white">
        <div className="relative flex flex-1 flex-col justify-between px-7 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
          <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-xl font-black text-blue-950 shadow-lg">
              TK
            </div>
            <p className="mt-4 text-sm font-bold tracking-[0.2em] text-blue-200">
              TEAM KEH & DEVINE
            </p>
          </div>

          <div className="relative my-16">
            <span className="inline-flex rounded-full border border-blue-300/40 bg-blue-400/15 px-4 py-2 text-xs font-bold text-blue-100">
              YOUR STUDENT COMPANION
            </span>

            <h1 className="mt-7 max-w-md text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl">
              Everything students need,
              <span className="text-blue-300"> in one place.</span>
            </h1>

            <p className="mt-5 max-w-sm text-base leading-7 text-slate-200">
              Access academic resources, accommodation, businesses, events and
              important student information from one simple platform.
            </p>

            <div className="mt-9 grid grid-cols-2 gap-3">
              {[
                { label: "Academics", icon: BookOpen },
                { label: "Accommodation", icon: Building2 },
                { label: "Events", icon: CalendarDays },
                { label: "Businesses", icon: BriefcaseBusiness },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/15 bg-white/10 p-4"
                  >
                    <Icon size={25} className="text-blue-200" />
                    <p className="mt-3 text-sm font-bold text-white">
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative space-y-3">
            <Link
              href="/app/register?next=%2Fapp"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-bold text-blue-950 transition hover:bg-blue-50"
            >
              Get started
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/app/login?next=%2Fapp"
              className="flex w-full items-center justify-center rounded-2xl border border-white/30 px-6 py-4 font-bold text-white transition hover:bg-white/10"
            >
              I already have an account
            </Link>

            <Link
              href="/"
              className="block pt-3 text-center text-sm font-medium text-slate-300 hover:text-white"
            >
              Visit the main website
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const displayName = user.name?.trim() || user.username || "Student";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-slate-50 pb-[calc(88px+env(safe-area-inset-bottom))]">
      <header className="bg-linear-to-br from-slate-950 via-blue-950 to-blue-900 px-5 pb-9 pt-[max(1.5rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-sm font-black text-blue-950">
                TK
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Team Keh & Devine
                </p>
                <p className="text-xs font-medium text-blue-200">
                  Student platform
                </p>
              </div>
            </div>

            <Link
              href="/app/profile"
              aria-label="Open your profile"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/15 font-bold text-white"
            >
              {initial}
            </Link>
          </div>

          <div className="mt-9">
            <p className="text-sm font-semibold text-blue-200">
              Welcome back,
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              {displayName}
            </h1>
            <p className="mt-2 text-sm font-medium text-blue-100">
              What would you like to explore today?
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto -mt-1 max-w-xl space-y-8 px-5 pt-6">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Explore services
            </h2>
            <span className="text-xs font-semibold text-slate-600">
              Your student essentials
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <Link
                  key={service.title}
                  href={service.href}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition active:scale-[0.98]"
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${service.color}`}
                  >
                    <Icon size={25} strokeWidth={2} />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-slate-950">
                    {service.title}
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    {service.description}
                  </p>

                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-950">
                    Explore
                    <ArrowRight size={13} />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-blue-950 p-5 text-white">
          <div className="flex items-center gap-2 text-blue-200">
            <Sparkles size={17} />
            <p className="text-xs font-bold uppercase tracking-wider">
              Need a starting point?
            </p>
          </div>

          <h2 className="mt-3 text-xl font-bold text-white">
            New to campus?
          </h2>

          <p className="mt-2 text-sm leading-6 text-blue-100">
            Visit the Freshers' Hub for useful information to help you get
            started.
          </p>

          <Link
            href="/app/services#freshers-hub"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-blue-950"
          >
            Open Freshers' Hub
            <ArrowRight size={16} />
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-950">Your account</h2>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {user.email}
          </p>

          <Link
            href="/app/profile"
            className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-950"
          >
            Open your profile
            <ArrowRight size={15} />
          </Link>
        </section>
      </div>
    </main>
  );
}

