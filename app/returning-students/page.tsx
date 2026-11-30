
const services = [
  {
    icon: "📚",
    title: "Academic Resources",
    description:
      "Access learning materials, study resources, tutorials and academic support.",
  },
  {
    icon: "📢",
    title: "School Information",
    description:
      "Stay updated on registration deadlines, academic calendars, examination timetables and notices.",
  },
  {
    icon: "🏠",
    title: "Accommodation",
    description:
      "Explore available student accommodation and rental options around FUTMinna.",
  },
  {
    icon: "💼",
    title: "Business Opportunities",
    description:
      "Discover businesses, services and opportunities within the student community.",
  },
  {
    icon: "🎟️",
    title: "Events & Activities",
    description:
      "Find campus events, workshops, entertainment and student programmes.",
  },
  {
    icon: "🤝",
    title: "Student Support",
    description:
      "Find useful guidance and information to help make university life easier.",
  },
];

export default function ReturningStudentsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      <section className="bg-[#102B5C] px-6 py-20 text-center text-white">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
          Returning Students
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">
          Your University Journey, Made Easier.
        </h1>

        <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
          Everything you need to stay informed, access useful resources,
          discover opportunities and make the most of your experience
          at FUTMinna.
        </p>

        <a
          href="#services"
          className="mt-8 inline-block rounded-lg bg-white px-7 py-3 font-semibold text-[#102B5C] hover:bg-blue-50"
        >
          Explore Student Services
        </a>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-800">
            Student Services
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Supporting You Beyond Freshers' Year.
          </h2>

          <p className="mt-3 max-w-2xl leading-7 text-slate-600">
            Whether you are in your second year or approaching graduation,
            Team Keh & Devine is building services to support your
            university experience.
          </p>
        </div>

        <div
          id="services"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {services.map((service) => (
            <article
              key={service.title}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
                {service.icon}
              </div>

              <h3 className="mt-5 text-xl font-bold">
                {service.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {service.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-blue-50 px-6 py-16">
        <div className="mx-auto max-w-5xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-800">
            Beyond Academics
          </p>

          <h2 className="mt-3 text-3xl font-bold text-[#102B5C]">
            University Life Is More Than Lectures.
          </h2>

          <p className="mx-auto mt-5 max-w-3xl leading-7 text-slate-600">
            Discover useful businesses, accommodation options, campus
            events and opportunities that can make your student experience
            more productive and enjoyable.
          </p>

          <a
            href="/"
            className="mt-7 inline-block rounded-lg bg-[#102B5C] px-7 py-3 font-semibold text-white hover:bg-blue-900"
          >
            Explore Our Platform
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-[#102B5C]">
          We're Building With Students in Mind.
        </h2>

        <p className="mt-4 leading-7 text-slate-600">
          Our mission is to create a reliable platform that brings
          important student services, information and opportunities
          together in one place.
        </p>
      </section>
    </main>
  );
}
