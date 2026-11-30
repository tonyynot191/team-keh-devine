
const categories = [
  {
    icon: "👗",
    title: "Fashion & Clothing",
    description: "Discover fashion brands, clothing vendors and accessories.",
  },
  {
    icon: "🍔",
    title: "Food & Restaurants",
    description: "Find food vendors, restaurants and student-friendly meals.",
  },
  {
    icon: "💻",
    title: "Technology & Gadgets",
    description: "Explore gadgets, electronics and technology services.",
  },
  {
    icon: "💇",
    title: "Beauty & Personal Care",
    description: "Discover salons, barbers, makeup artists and beauty services.",
  },
  {
    icon: "📚",
    title: "Education & Tutorials",
    description: "Find learning resources, tutorials and academic services.",
  },
  {
    icon: "🛠️",
    title: "Other Services",
    description: "Explore businesses offering useful services to students.",
  },
];

export default function AdvertisingPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      <section className="bg-[#102B5C] px-6 py-20 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Business Advertising
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">
          Helping Businesses Reach More Students.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
          Discover businesses, products and services around the FUTMinna
          community. Find what you need and support businesses growing
          within the student community.
        </p>

        <a
          href="#categories"
          className="mt-8 inline-block rounded-lg bg-white px-7 py-3 font-semibold text-[#102B5C] hover:bg-blue-50"
        >
          Explore Categories
        </a>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-bold">Explore Business Categories</h2>
          <p className="mt-3 leading-7 text-slate-600">
            Find products and services that make student life easier,
            more convenient and more enjoyable.
          </p>
        </div>

        <div
          id="categories"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {categories.map((category) => (
            <article
              key={category.title}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
                {category.icon}
              </div>

              <h3 className="mt-5 text-xl font-bold">
                {category.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {category.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-blue-50 px-6 py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-800">
              For Business Owners
            </p>

            <h2 className="mt-3 text-3xl font-bold text-[#102B5C]">
              Put Your Business in Front of the Student Community.
            </h2>

            <p className="mt-5 leading-7 text-slate-600">
              Team Keh & Devine provides advertising opportunities for
              businesses that want to reach FUTMinna students and the
              wider university community.
            </p>

            <a
              href="/contact"
              className="mt-7 inline-block rounded-lg bg-[#102B5C] px-7 py-3 font-semibold text-white hover:bg-blue-900"
            >
              Contact Our Team
            </a>
          </div>

          <div className="rounded-2xl bg-[#102B5C] p-8 text-white">
            <h3 className="text-2xl font-bold">
              How Our Advertising Works
            </h3>

            <div className="mt-7 space-y-6">
              {[
                ["01", "Contact our team", "Tell us about your business and advertising needs."],
                ["02", "Submit your details", "Provide your business information and promotional materials."],
                ["03", "Review and approval", "Our team checks the information before publication."],
                ["04", "Publication", "Approved advertisements are uploaded and managed by our team."],
              ].map(([number, title, description]) => (
                <div key={number} className="flex gap-4">
                  <span className="font-bold text-blue-300">{number}</span>
                  <div>
                    <h4 className="font-semibold">{title}</h4>
                    <p className="mt-1 text-sm leading-6 text-blue-100">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-[#102B5C]">
          Discover. Connect. Support Local Businesses.
        </h2>

        <p className="mt-4 leading-7 text-slate-600">
          Team Keh & Devine is building a platform where students can
          discover useful businesses and businesses can connect with
          a growing student audience.
        </p>
      </section>
    </main>
  );
}
