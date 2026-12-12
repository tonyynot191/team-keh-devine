import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";

import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/src/prisma/db";
import { verifySession } from "@/lib/auth/session";

const services = [
  {
    icon: "🎓",
    title: "Academic Hub",
    description:
      "Academic resources, tutorials, learning materials and student support.",
    href: "/academics",
  },
  {
    icon: "🏠",
    title: "Accommodation & Rent",
    description:
      "Find available hostels, rooms and apartments around FUTMinna.",
    href: "/accommodation",
  },
  {
    icon: "📢",
    title: "Business Advertising",
    description:
      "Discover businesses, products and services advertised on our platform.",
    href: "/advertising",
  },
  {
    icon: "🎟️",
    title: "Events & Tickets",
    description:
      "Discover campus events, register and get your event tickets.",
    href: "/events",
  },
  {
    icon: "📚",
    title: "Freshers' Hub",
    description:
      "Everything aspirants and newly admitted students need to get started.",
    href: "/freshers-hub",
  },
  {
    icon: "🔔",
    title: "School Announcements",
    description:
      "Stay informed about important FUTMinna news and updates.",
    href: "/announcements",
  },
];

const audiences = [
  {
    title: "Aspirants",
    description:
      "Preparing for admission into FUTMinna? Find useful admission guidance and resources.",
    href: "/freshers-hub",
  },
  {
    title: "New Students",
    description:
      "Get ready for campus life with accommodation, registration and academic guidance.",
    href: "/freshers-hub",
  },
  {
    title: "Returning Students",
    description:
      "Access academic support, accommodation, business services and campus events.",
    href: "/academics",
  },
];

const dashboardServices = [
  {
    icon: "📚",
    name: "Academics",
    description: "Learning resources",
    href: "/academics",
  },
  {
    icon: "🏠",
    name: "Housing",
    description: "Find accommodation",
    href: "/accommodation",
  },
  {
    icon: "🎟️",
    name: "Events",
    description: "Campus experiences",
    href: "/events",
  },
  {
    icon: "📢",
    name: "Business",
    description: "Explore businesses",
    href: "/advertising",
  },
];

async function HomeContent() {
  await connection();

  const session = await verifySession();

  if (!session) redirect("/login?next=/");

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (!user || !user.isActive) redirect("/login?next=/");

  return (
    <main className="min-h-screen bg-white text-slate-900">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#10264A]">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:py-24 lg:grid-cols-2 lg:px-8 lg:py-32">

          {/* HERO TEXT */}
          <div>

            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-100">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Your FUTMinna Student Services Hub
            </div>

            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Everything Students Need,
              <span className="text-blue-300"> In One Place.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-blue-100/80 sm:text-lg">
              From academic support and accommodation to business advertising
              and event tickets, Team Keh & Devine makes student life easier.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">

              <Link
                href="/freshers-hub"
                className="rounded-lg bg-white px-7 py-4 text-sm font-extrabold text-blue-950 transition hover:bg-blue-50"
              >
                Explore Freshers' Hub →
              </Link>

              <a
                href="#services"
                className="rounded-lg border border-white/30 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Explore Services
              </a>

            </div>

            {/* PLATFORM STATISTICS */}
            <div className="mt-12 flex flex-wrap gap-8 border-t border-white/15 pt-8">

              <div>
                <p className="text-2xl font-black text-white">6+</p>
                <p className="mt-1 text-xs text-blue-200">
                  Service categories
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-white">1</p>
                <p className="mt-1 text-xs text-blue-200">
                  Convenient platform
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-white">24/7</p>
                <p className="mt-1 text-xs text-blue-200">
                  Website access
                </p>
              </div>

            </div>
          </div>

          {/* INTERACTIVE HERO DASHBOARD */}
          <div className="relative mx-auto w-full max-w-lg">

            {/* FLOATING DASHBOARD */}
            <div className="hero-dashboard rounded-[30px] border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-xl sm:p-5">

              <div className="rounded-[24px] bg-white p-5 sm:p-8">

                {/* DASHBOARD HEADING */}
                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[2px] text-blue-700">
                      Welcome to
                    </p>

                    <h2 className="mt-2 text-2xl font-black tracking-tight text-blue-950 sm:text-3xl">
                      Campus Life.
                    </h2>

                    <p className="mt-2 text-xs text-slate-500">
                      Your student experience starts here.
                    </p>
                  </div>

                  <div className="hero-cap text-4xl sm:text-5xl">
                    🎓
                  </div>

                </div>

                {/* INTERACTIVE SERVICE CARDS */}
                <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">

                  {dashboardServices.map((item, index) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="hero-service-card group rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-all duration-300 hover:border-blue-200 hover:bg-blue-50 hover:shadow-lg sm:p-5"
                      style={{
                        animationDelay: `${index * 140}ms`,
                      }}
                    >

                      <div className="flex items-center justify-between">

                        <span className="hero-service-icon text-3xl transition-transform duration-300 group-hover:scale-125 sm:text-4xl">
                          {item.icon}
                        </span>

                        <span className="text-sm text-blue-700 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                          ↗
                        </span>

                      </div>

                      <h3 className="mt-4 text-sm font-extrabold text-slate-800 sm:text-base">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
                        {item.description}
                      </p>

                    </Link>
                  ))}

                </div>

                {/* STUDENT JOURNEY PROGRESS */}
                <div className="hero-progress-card mt-5 rounded-2xl bg-[#172B61] p-5 text-white sm:p-6">

                  <div className="flex items-center justify-between gap-3">

                    <p className="text-[10px] font-extrabold uppercase tracking-[2px] text-blue-200 sm:text-xs">
                      Your student journey
                    </p>

                    <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold text-blue-100">
                      Explore
                    </span>

                  </div>

                  <h3 className="mt-3 text-xl font-black sm:text-2xl">
                    Starts right here.
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-blue-100/75">
                    Everything you need to navigate student life in one place.
                  </p>

                  <div className="hero-progress-track mt-5 h-2.5 overflow-hidden rounded-full bg-white/20">
                    <div className="hero-progress-fill h-full rounded-full bg-blue-300" />
                  </div>

                  <div className="mt-2 flex justify-between text-[10px] text-blue-200">
                    <span>Your journey</span>
                    <span>Getting started</span>
                  </div>

                </div>

              </div>
            </div>

            {/* FLOATING INFORMATION BADGE */}
            <div className="hero-floating-badge absolute -bottom-5 left-2 rounded-2xl bg-white px-5 py-4 shadow-2xl sm:-left-6 sm:px-6">

              <p className="text-sm font-black text-blue-950 sm:text-base">
                One platform.
              </p>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Multiple opportunities.
              </p>

            </div>

            {/* DECORATIVE GLOW */}
            <div className="pointer-events-none absolute -right-8 -top-8 -z-10 h-32 w-32 rounded-full bg-blue-400/20 blur-3xl" />

          </div>

        </div>
      </section>

      {/* SERVICES SECTION */}
      <section
        id="services"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 lg:px-8"
      >

        <div className="mx-auto mb-14 max-w-2xl text-center">

          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            What We Offer
          </p>

          <h2 className="mt-4 text-3xl font-black text-blue-950 sm:text-4xl">
            Everything You Need, All in One Place
          </h2>

          <p className="mt-5 leading-7 text-slate-500">
            Explore services designed to support your academic journey,
            campus lifestyle and business opportunities.
          </p>

        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
            >

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
                {service.icon}
              </div>

              <h3 className="mt-6 text-lg font-extrabold text-blue-950">
                {service.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {service.description}
              </p>

              <p className="mt-6 text-sm font-bold text-blue-800">
                Explore service →
              </p>

            </Link>
          ))}

        </div>
      </section>

      {/* FRESHERS HUB SECTION */}
      <section className="bg-slate-50 py-24">

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2 lg:px-8">

          <div>

            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              A Special Welcome
            </p>

            <h2 className="mt-4 text-3xl font-black leading-tight text-blue-950 sm:text-4xl">
              New to FUTMinna?
              <span className="text-blue-700">
                {" "}We've Got You Covered.
              </span>
            </h2>

            <p className="mt-6 leading-8 text-slate-600">
              Starting university can be overwhelming. Our Freshers' Hub is
              designed to help aspirants and newly admitted students navigate
              admission, registration, accommodation and campus life.
            </p>

            <div className="mt-8 space-y-4">

              {[
                "Admission and registration guidance",
                "Accommodation and hostel information",
                "Academic resources and learning support",
                "Campus information and student essentials",
              ].map((item) => (

                <div key={item} className="flex items-center gap-3">

                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
                    ✓
                  </span>

                  <p className="text-sm font-medium text-slate-700">
                    {item}
                  </p>

                </div>

              ))}

            </div>

            <Link
              href="/freshers-hub"
              className="mt-9 inline-flex rounded-lg bg-blue-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-800"
            >
              Visit Freshers' Hub →
            </Link>

          </div>

          <div className="rounded-3xl bg-blue-950 p-8 text-white sm:p-12">

            <div className="text-6xl">🎓</div>

            <p className="mt-8 text-xs font-bold uppercase tracking-[3px] text-blue-300">
              Your University Journey
            </p>

            <h3 className="mt-4 text-3xl font-black">
              From Admission to Graduation.
            </h3>

            <p className="mt-5 leading-7 text-blue-100/75">
              Find useful guidance and services to help you settle into
              university life with confidence.
            </p>

            <div className="mt-9 border-t border-white/20 pt-6">

              <p className="text-sm font-bold">
                TEAM KEH & DEVINE
              </p>

              <p className="mt-1 text-xs text-blue-200">
                Supporting the FUTMinna student community.
              </p>

            </div>
          </div>

        </div>
      </section>

      {/* WHO WE SERVE */}
      <section className="mx-auto max-w-7xl px-5 py-24 lg:px-8">

        <div className="mb-12 text-center">

          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            Who We Serve
          </p>

          <h2 className="mt-4 text-3xl font-black text-blue-950">
            Supporting Every Stage of Student Life
          </h2>

        </div>

        <div className="grid gap-6 md:grid-cols-3">

          {audiences.map((audience, index) => (

            <div
              key={audience.title}
              className="rounded-2xl border border-slate-200 p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
            >

              <span className="text-sm font-black text-blue-700">
                0{index + 1}
              </span>

              <h3 className="mt-5 text-xl font-extrabold text-blue-950">
                {audience.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {audience.description}
              </p>

              <Link
                href={audience.href}
                className="mt-6 inline-block text-sm font-bold text-blue-800 hover:text-blue-600"
              >
                Learn More →
              </Link>

            </div>

          ))}

        </div>
      </section>

      {/* ANNOUNCEMENTS SECTION */}
      <section className="bg-blue-50 py-20">

        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 md:flex-row md:items-center lg:px-8">

          <div className="max-w-2xl">

            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Stay Informed
            </p>

            <h2 className="mt-4 text-3xl font-black text-blue-950">
              Never Miss an Important Update.
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Access important FUTMinna announcements, admission updates,
              academic schedules and student information in one place.
            </p>

          </div>

          <Link
            href="/announcements"
            className="shrink-0 rounded-lg bg-blue-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-800"
          >
            View Announcements →
          </Link>

        </div>
      </section>

    </main>
  );
}


export default function Home() {
  return (
    <Suspense fallback={<WebsiteLoadingSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}