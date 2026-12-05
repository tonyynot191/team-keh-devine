"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Listing = {
  id: number;
  title: string;
  type: string;
  location: string;
  address: string | null;
  description: string;
  facilities: string | null;
  photoUrls: string | null;
  rentAmountKobo: number | null;
  paymentPeriod: string | null;
  availabilityStatus: string;
  contactPhone: string | null;
  contactEmail: string | null;
};

function getPhotos(value: string | null): string[] {
  try {
    const photos = JSON.parse(value || "[]");
    return Array.isArray(photos)
      ? photos.filter((photo): photo is string => typeof photo === "string")
      : [];
  } catch {
    return [];
  }
}

function formatRent(amount: number | null, period: string | null) {
  if (amount === null) return "Price not provided";

  const price = `₦${(amount / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

  return period ? `${price} / ${period.toLowerCase()}` : price;
}

export default function AppAccommodationPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch("/api/accommodation", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load accommodation.");
        }

        if (active) setItems(data.accommodations || []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load accommodation.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 pb-28">
      <header className="bg-linear-to-br from-slate-950 via-blue-950 to-blue-900 px-5 py-8 text-white">
        <div className="mx-auto max-w-xl">
          <Link href="/app/services" className="text-sm font-semibold text-blue-200">
            ← Student Services
          </Link>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-blue-200">
            TEAM KEH & DEVINE
          </p>
          <h1 className="mt-2 text-3xl font-bold">Accommodation</h1>
          <p className="mt-2 text-sm leading-6 text-blue-100">
            Find verified accommodation listings published for students.
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-xl space-y-4 px-4 py-6">
        {loading ? (
          <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
            Loading accommodation...
          </p>
        ) : error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-bold text-slate-900">No listings available yet</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Verified accommodation options will appear here when published by Team Keh & Devine.
            </p>
            <Link href="/app/contact" className="mt-5 inline-block rounded-xl bg-blue-900 px-5 py-3 text-sm font-semibold text-white">
              Contact us
            </Link>
          </div>
        ) : (
          items.map((item) => {
            const photos = getPhotos(item.photoUrls);

            return (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {photos[0] ? (
                  <img src={photos[0]} alt={item.title} className="h-48 w-full object-cover" />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-blue-50 text-sm text-blue-900">
                    Photograph not provided
                  </div>
                )}
                <div className="p-5">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                    {item.type}
                  </span>
                  <h2 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{item.location}</p>
                  {item.address && <p className="mt-1 text-xs text-slate-500">{item.address}</p>}
                  <p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p>
                  {item.facilities && (
                    <p className="mt-3 text-sm text-slate-600">
                      <strong>Facilities:</strong> {item.facilities}
                    </p>
                  )}
                  <p className="mt-4 font-bold text-blue-950">
                    {formatRent(item.rentAmountKobo, item.paymentPeriod)}
                  </p>
                  <p className={`mt-2 text-xs font-semibold ${item.availabilityStatus === "AVAILABLE" ? "text-green-700" : "text-amber-700"}`}>
                    {item.availabilityStatus === "AVAILABLE"
                      ? "Available"
                      : item.availabilityStatus === "RENTED"
                        ? "Rented"
                        : "Currently unavailable"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.contactPhone && (
                      <a href={`tel:${item.contactPhone}`} className="rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white">
                        Call to Enquire
                      </a>
                    )}
                    {item.contactEmail && (
                      <a href={`mailto:${item.contactEmail}`} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
                        Email
                      </a>
                    )}
                    {!item.contactPhone && !item.contactEmail && (
                      <Link href="/app/contact" className="rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white">
                        Make an Enquiry
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}