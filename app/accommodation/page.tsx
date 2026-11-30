
const properties = [
  {
    name: "Student Hostel",
    type: "Hostel Accommodation",
    location: "Near FUTMinna",
    price: "Price to be confirmed",
    description:
      "Comfortable accommodation option for students looking for a place close to campus.",
  },
  {
    name: "Private Student Room",
    type: "Single Room",
    location: "Minna",
    price: "Price to be confirmed",
    description:
      "A private room option for students who prefer a quieter living environment.",
  },
  {
    name: "Shared Student Apartment",
    type: "Shared Apartment",
    location: "Minna",
    price: "Price to be confirmed",
    description:
      "An option for students interested in sharing accommodation with others.",
  },
];

export default function AccommodationPage() {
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
          Discover student hostels, rooms and apartments around FUTMinna.
          We help students find accommodation with greater ease.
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
          <h2 className="text-3xl font-bold">Accommodation Options</h2>
          <p className="mt-3 text-slate-600">
            Explore accommodation categories available to students.
          </p>
        </div>

        <div id="properties" className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <article
              key={property.name}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex h-48 items-center justify-center bg-blue-100">
                <span className="text-5xl">🏠</span>
              </div>

              <div className="p-6">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                  {property.type}
                </span>

                <h3 className="mt-4 text-xl font-bold">
                  {property.name}
                </h3>

                <p className="mt-2 text-sm text-slate-600">
                  📍 {property.location}
                </p>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {property.description}
                </p>

                <p className="mt-5 font-bold text-[#102B5C]">
                  {property.price}
                </p>

                <a
                  href="/contact"
                  className="mt-5 block rounded-lg bg-[#102B5C] px-5 py-3 text-center font-semibold text-white hover:bg-blue-900"
                >
                  Make an Enquiry
                </a>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-8 text-sm text-slate-500">
          These are demonstration listings, not verified available properties.
          Actual properties, photographs, prices and locations will be published
          by Team Keh & Devine after review.
        </p>
      </section>
    </main>
  );
}
