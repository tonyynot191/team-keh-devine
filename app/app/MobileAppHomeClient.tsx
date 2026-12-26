
"use client";
import { useEffect, useRef, useState } from "react";

import Image from "next/image";
import Link from "next/link";
import NotificationBell from "@/app/components/NotificationBell";
import {
  BookOpen,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  GraduationCap,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export type AppUser = {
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
    href: "/app/services?section=accommodation",
    icon: Building2,
    color: "bg-amber-100 text-amber-800",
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
    href: "/app/services?section=freshers-hub",
    icon: GraduationCap,
    color: "bg-green-100 text-green-800",
  },
];


function BusinessAdsCarousel() {
  const [ads, setAds] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/business-ads", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success && Array.isArray(data.ads)) setAds(data.ads);
      })
      .catch((error) => {
        if (error.name !== "AbortError") console.error(error);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (ads.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % ads.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [ads.length]);

  useEffect(() => {
    const container = carouselRef.current;
    if (!container) return;
    container.scrollTo({
      left: container.clientWidth * activeIndex,
      behavior: "smooth",
    });
  }, [activeIndex]);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-black text-slate-950">Business spotlight</h2>
        <p className="text-sm text-slate-500">Discover businesses serving students.</p>
      </div>

      {ads.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
          <p className="font-bold text-slate-800">Business spotlight coming soon</p>
          <p className="mt-1 text-sm text-slate-500">Check back for featured student businesses.</p>
        </div>
      ) : (
        <>
          <div
            ref={carouselRef}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth rounded-3xl"
            onScroll={(event) => {
              const width = event.currentTarget.clientWidth;
              if (width > 0) {
                setActiveIndex(Math.round(event.currentTarget.scrollLeft / width));
              }
            }}
          >
            {ads.map((ad) => (
              <article
                key={ad.id}
                className="relative min-w-full snap-center overflow-hidden rounded-3xl bg-slate-900 text-white"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: ad.imageUrl
                      ? 'url("' + ad.imageUrl + '")'
                      : "linear-gradient(135deg, #10264A, #2563eb)",
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent" />
                <div className="relative flex min-h-64 flex-col justify-end p-6">
                  {ad.category && (
                    <span className="mb-2 w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                      {ad.category}
                    </span>
                  )}
                  <h3 className="text-2xl font-black">{ad.title}</h3>
                  {ad.businessName && (
                    <p className="mt-1 text-sm font-semibold text-blue-100">{ad.businessName}</p>
                  )}
                  {ad.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-white/90">{ad.description}</p>
                  )}
                  {ad.targetUrl && (
                    <a
                      href={ad.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex w-fit items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-950"
                    >
                      Discover business →
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          {ads.length > 1 && (
            <div className="flex justify-center gap-2">
              {ads.map((ad, index) => (
                <button
                  key={ad.id}
                  type="button"
                  aria-label={`Show business ad ${index + 1}`}
                  onClick={() => setActiveIndex(index)}
                  className={`h-2 rounded-full ${
                    activeIndex === index ? "w-6 bg-blue-900" : "w-2 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function MobileAppHome({
  initialUser,
}: {
  initialUser: AppUser | null;
}) {
  const user = initialUser;

  const displayName = user?.name?.trim() || user?.username || "Student";

  return (
    <>
      {!user ? (
        <main
          data-guest-home="true"
          className="flex min-h-screen flex-col overflow-hidden bg-slate-950 text-white"
        >
          <div className="relative flex flex-1 flex-col justify-between px-7 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
            <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />

            <div className="relative">
              <Image
                src="/team-keh-devine-logo.png"
                alt="Team Keh & Devine"
                width={56}
                height={56}
                priority
                className="h-14 w-14 rounded-2xl bg-white p-1 object-contain shadow-lg"
              />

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
                Access academic resources, accommodation, businesses, events
                and important student information from one simple platform.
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
      ) : (
        <main className="bg-slate-50 pb-[calc(64px+env(safe-area-inset-bottom))]">
          <header className="bg-linear-to-br from-slate-950 via-blue-950 to-blue-900 px-5 pb-9 pt-[max(1.5rem,env(safe-area-inset-top))] text-white">
            <div className="mx-auto max-w-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Image
                    src="/team-keh-devine-logo.png"
                    alt="Team Keh & Devine"
                    width={44}
                    height={44}
                    priority
                    className="h-11 w-11 rounded-xl bg-white p-1 object-contain"
                  />

                  <div>
                    <p className="text-sm font-bold text-white">
                      Team Keh & Devine
                    </p>
                    <p className="text-xs font-medium text-blue-200">
                      Student platform
                    </p>
                  </div>
                </div>

                <NotificationBell appMode />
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
            <BusinessAdsCarousel />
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
                href="/app/services?section=freshers-hub"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-blue-950 dark:bg-blue-950 dark:text-white"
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
      )}
    </>
  );
}




