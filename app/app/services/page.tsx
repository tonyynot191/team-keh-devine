import Link from "next/link";
import AdvertisingPage from "../../advertising/page";
import FreshersHubPage from "../../freshers-hub/page";
import AnnouncementsPage from "../../announcements/page";
import AppRouteLinkAdapter from "../AppRouteLinkAdapter";

export default function MobileServicesPage() {
  return (
    <AppRouteLinkAdapter>
      <main className="min-h-screen w-full min-w-0 overflow-x-hidden bg-slate-50 pb-24">
        <section className="bg-linear-to-br from-slate-950 via-blue-950 to-blue-900 px-5 py-8 text-white lg:px-10 lg:py-14">
          <div className="mx-auto w-full max-w-xl lg:max-w-7xl">
            <p className="text-sm font-semibold text-blue-200">
              TEAM KEH & DEVINE
            </p>
            <h1 className="mt-2 text-3xl font-bold">Student Services</h1>
            <p className="mt-2 text-sm text-blue-100">
              Explore accommodation, businesses, freshers' information and important announcements.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-xl min-w-0 space-y-8 px-4 py-8 lg:max-w-7xl lg:space-y-12 lg:px-10 lg:py-12">
          <Link
            href="/app/accommodation"
            className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Housing and Rentals
            </p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Student Accommodation
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Browse verified hostels, rooms and apartments published by Team Keh & Devine.
            </p>
            <span className="mt-4 inline-block text-sm font-bold text-blue-800">
              Browse accommodation â†’
            </span>
          </Link>

          <section id="business-ads" className="min-w-0 scroll-mt-6">
            <AdvertisingPage />
          </section>

          <section id="freshers-hub" className="min-w-0 scroll-mt-6">
            <FreshersHubPage />
          </section>

          <section id="announcements" className="min-w-0 scroll-mt-6">
            <AnnouncementsPage />
          </section>
        </div>
      </main>
    </AppRouteLinkAdapter>
  );
}
