import WebsiteLoadingSkeleton from "@/app/components/WebsiteLoadingSkeleton";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/src/prisma/db";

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

function AccommodationFallback() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-24 text-center">
      <p className="font-semibold text-[#102B5C]">
        Loading accommodation listings...
      </p>
    </main>
  );
}

async function AccommodationContent() {
  await connection();

  let properties: Listing[] = [];

  try {
    const records = await db.orm.public.Accommodation.all();

    properties = records
  .map((item) => ({ ...item, type: item._type }))
  .map((item) => ({ ...item, type: item._type }))
  .filter((item) => item.status === "PUBLISHED")
  .sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );
  } catch (error) {
    console.error("Accommodation page retrieval error:", error);
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <section className="bg-[#102B5C] px-6 py-20 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Accommodation & Rentals
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">
          Find a Place You Can Call Home.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-blue-100">
          Explore verified student accommodation listings published by Team Keh & Devine.
        </p>

        <a
          href="#properties"
          className="mt-8 inline-block rounded-lg bg-white px-7 py-3 font-semibold text-[#102B5C] hover:bg-blue-50"
        >
          Explore Accommodation
        </a>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10">
          <h2 className="text-3xl font-bold">Available Accommodation</h2>
          <p className="mt-3 text-slate-600">
            Property details and availability are supplied by the listing administrator.
          </p>
        </div>

        {properties.length === 0 ? (
          <div
            id="properties"
            className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"
          >
            <h3 className="text-xl font-bold">
              No accommodation listings yet
            </h3>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
              Verified accommodation options will appear here once Team Keh & Devine publishes them.
            </p>

            <Link
              href="/contact"
              className="mt-6 inline-block rounded-lg bg-[#102B5C] px-6 py-3 font-semibold text-white hover:bg-blue-900"
            >
              Contact Team Keh & Devine
            </Link>
          </div>
        ) : (
          <div
            id="properties"
            className="grid gap-7 md:grid-cols-2 lg:grid-cols-3"
          >
            {properties.map((property) => {
              const photos = getPhotos(property.photoUrls);

              return (
                <article
                  key={property.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {photos[0] ? (
                    <img
                      src={photos[0]}
                      alt={property.title}
                      className="h-52 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-52 items-center justify-center bg-blue-50 text-sm font-medium text-blue-900">
                      Photograph not provided
                    </div>
                  )}

                  <div className="p-6">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                      {property.type}
                    </span>

                    <h3 className="mt-4 text-xl font-bold">
                      {property.title}
                    </h3>

                    <p className="mt-2 text-sm text-slate-600">
                      {property.location}
                    </p>

                    {property.address && (
                      <p className="mt-1 text-sm text-slate-500">
                        {property.address}
                      </p>
                    )}

                    <p className="mt-4 text-sm leading-6 text-slate-600">
                      {property.description}
                    </p>

                    {property.facilities && (
                      <p className="mt-3 text-sm text-slate-600">
                        <span className="font-semibold">Facilities:</span>{" "}
                        {property.facilities}
                      </p>
                    )}

                    <p className="mt-5 font-bold text-[#102B5C]">
                      {formatRent(
                        property.rentAmountKobo,
                        property.paymentPeriod
                      )}
                    </p>

                    <p
                      className={`mt-2 text-xs font-semibold ${
                        property.availabilityStatus === "AVAILABLE"
                          ? "text-green-700"
                          : "text-amber-700"
                      }`}
                    >
                      {property.availabilityStatus === "AVAILABLE"
                        ? "Available"
                        : property.availabilityStatus === "RENTED"
                          ? "Rented"
                          : "Currently unavailable"}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                      {property.contactPhone && (
                        <a
                          href={`tel:${property.contactPhone}`}
                          className="rounded-lg bg-[#102B5C] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-900"
                        >
                          Call to Enquire
                        </a>
                      )}

                      {property.contactEmail && (
                        <a
                          href={`mailto:${property.contactEmail}`}
                          className="rounded-lg border border-slate-300 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Email
                        </a>
                      )}

                      {!property.contactPhone &&
                        !property.contactEmail && (
                          <Link
                            href="/contact"
                            className="rounded-lg bg-[#102B5C] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-900"
                          >
                            Make an Enquiry
                          </Link>
                        )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function AccommodationPage() {
  return (
    <Suspense fallback={<WebsiteLoadingSkeleton />}>
      <AccommodationContent />
    </Suspense>
  );
}
