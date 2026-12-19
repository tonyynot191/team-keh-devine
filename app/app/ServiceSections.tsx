"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { openTab } from "./openTab";
import ScreenError from "./ScreenError";

const titles = {
  accommodation: "Accommodation",
  "freshers-hub": "Freshers' Hub",
  announcements: "Announcement Center",
};

type Props = {
  hero: ReactNode;
  teaser: ReactNode;
  ads: ReactNode;
  accommodation: ReactNode;
  freshers: ReactNode;
  announcements: ReactNode;
};

function Sections(props: Props) {
  const value = useSearchParams().get("section") ?? "";
  // Unknown values fall back to the overview.
  const section = Object.hasOwn(titles, value) ? (value as keyof typeof titles) : null;

  useEffect(() => {
    if (section) window.scrollTo(0, 0);
  }, [section]);

  const shows = (name: keyof typeof titles) => !section || section === name;

  return (
    <>
      {section ? (
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => openTab("/app/services")}
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-blue-700"
          >
            <ArrowLeft size={18} /> Services
          </button>
          <h1 className="text-base font-bold text-slate-900">{titles[section]}</h1>
        </div>
      ) : (
        props.hero
      )}
      {section === "accommodation" ? (
        props.accommodation
      ) : (
        <div className="mx-auto w-full max-w-xl min-w-0 space-y-8 px-4 py-8 lg:max-w-7xl lg:space-y-12 lg:px-10 lg:py-12">
          {!section && props.teaser}
          <section hidden={section !== null} className="min-w-0">{props.ads}</section>
          <section hidden={!shows("freshers-hub")} className="min-w-0">{props.freshers}</section>
          <section hidden={!shows("announcements")} className="min-w-0">
            <ScreenError name="Announcements">{props.announcements}</ScreenError>
          </section>
        </div>
      )}
    </>
  );
}

export default function ServiceSections(props: Props) {
  return (
    <Suspense fallback={<p className="p-6 text-center text-sm text-slate-500">Loading...</p>}>
      <Sections {...props} />
    </Suspense>
  );
}
