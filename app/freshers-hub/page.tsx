
const sections = [
  {
    icon: "🎓",
    title: "Admission Guide",
    description: "Understand the admission process, screening requirements and important admission procedures.",
    items: ["Admission requirements", "Screening guidance", "Admission updates"],
  },
  {
    icon: "📝",
    title: "School Registration",
    description: "Get guidance on the steps required to complete your university registration.",
    items: ["Acceptance fee guidance", "School fee information", "Course registration"],
  },
  {
    icon: "📚",
    title: "Academic Resources",
    description: "Prepare for academic life with useful learning resources and support.",
    items: ["Course information", "Study materials", "Tutorial assistance"],
  },
  {
    icon: "🏠",
    title: "Accommodation",
    description: "Explore available hostels, rooms and apartments around FUTMinna.",
    items: ["Available hostels", "Off-campus housing", "Rental enquiries"],
  },
  {
    icon: "🗺️",
    title: "Campus Guide",
    description: "Get familiar with important university locations and facilities.",
    items: ["Campus locations", "Important offices", "Campus facilities"],
  },
  {
    icon: "🛍️",
    title: "Student Essentials",
    description: "Discover useful products, businesses and services for university life.",
    items: ["Books and stationery", "Food and groceries", "Student services"],
  },
];

const checklist = [
  "Understand your admission requirements",
  "Complete your admission documentation",
  "Get information about school fees",
  "Arrange your accommodation",
  "Prepare for course registration",
  "Familiarise yourself with the campus",
];

export default function FreshersHub() {
  return (
    <main className="min-h-screen bg-white text-slate-900">

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#10264A]">
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 py-24 text-center sm:py-28">
          <span className="inline-block rounded-full border border-blue-300/30 bg-white/10 px-5 py-2 text-xs font-bold uppercase tracking-widest text-blue-100">
            FUTMinna Freshers' Hub
          </span>

          <h2 className="mx-auto mt-8 max-w-4xl text-4xl font-black leading-tight text-white sm:text-6xl">
            Your Journey Into University Life
            <span className="text-blue-300"> Starts Here.</span>
          </h2>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-blue-100/80 sm:text-lg">
            Are you an aspirant or newly admitted student of the Federal
            University of Technology, Minna? Find useful information,
            accommodation, academic resources and essential student services
            in one place.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a
              href="#resources"
              className="rounded-lg bg-white px-7 py-4 text-sm font-extrabold text-blue-950 hover:bg-blue-50"
            >
              Explore Student Resources
            </a>
            <a
              href="#checklist"
              className="rounded-lg border border-white/30 px-7 py-4 text-sm font-bold text-white hover:bg-white/10"
            >
              Student Checklist
            </a>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            Welcome To FUTMinna
          </p>
          <h2 className="mt-4 text-3xl font-black text-blue-950">
            Everything You Need to Get Started
          </h2>
          <p className="mt-5 leading-8 text-slate-500">
            Starting university comes with many questions. We have organised
            useful resources to help you understand the admission process,
            prepare for academic activities and settle into campus life.
          </p>
        </div>
      </section>

      {/* RESOURCE CATEGORIES */}
      <section id="resources" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-12">
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Explore Our Resources
            </p>
            <h2 className="mt-4 text-3xl font-black text-blue-950">
              Your Student Resource Centre
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-slate-500">
              Browse the different areas of support available to help you
              prepare for your university experience.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((section) => (
              <div
                key={section.title}
                className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
                  {section.icon}
                </div>

                <h3 className="mt-6 text-xl font-extrabold text-blue-950">
                  {section.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {section.description}
                </p>

                <ul className="mt-6 space-y-3">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-slate-600">
                      <span className="font-bold text-blue-700">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHECKLIST */}
      <section id="checklist" className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Prepare For University
            </p>
            <h2 className="mt-4 text-3xl font-black leading-tight text-blue-950 sm:text-4xl">
              Your New Student Preparation Checklist
            </h2>
            <p className="mt-5 leading-8 text-slate-500">
              Use this checklist to keep track of important things you may
              need to prepare before resumption. This is a general preparation
              guide, not an official university registration checklist.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 p-7 shadow-sm sm:p-9">
            <h3 className="text-xl font-extrabold text-blue-950">
              Things To Prepare
            </h3>

            <div className="mt-7 space-y-5">
              {checklist.map((item, index) => (
                <div key={item} className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-800">
                    {index + 1}
                  </div>
                  <p className="pt-1 text-sm leading-6 text-slate-600">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ACCOMMODATION PROMOTION */}
      <section className="bg-blue-950 py-20 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 px-5 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-300">
              Find Your Space
            </p>
            <h2 className="mt-5 text-3xl font-black sm:text-4xl">
              Still Looking for Accommodation?
            </h2>
            <p className="mt-5 leading-8 text-blue-100/70">
              Explore accommodation listings made available through Team Keh
              & Devine. Find information about available rooms, hostels and
              apartments before making your decision.
            </p>
          </div>

          <a
            href="/accommodation"
            className="shrink-0 rounded-lg bg-white px-7 py-4 text-sm font-extrabold text-blue-950 hover:bg-blue-50"
          >
            Explore Accommodation →
          </a>
        </div>
      </section>

      
      {/* OFFICIAL INFORMATION */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="rounded-2xl border-2 border-blue-200 bg-blue-50 p-7 sm:p-10 dark:border-slate-600 dark:bg-slate-900">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-950 text-white dark:bg-blue-700">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-7 w-7"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 7h.01" />
  </svg>
</div>

            <div>
              <h2 className="text-2xl font-black text-blue-950 dark:text-white">
                Important University Information
              </h2>
              <p className="mt-4 max-w-3xl font-medium leading-8 text-slate-800 dark:text-slate-100">
                For official admission requirements, registration deadlines,
                school fees and university policies, always verify information
                through FUTMinna's official communication channels.
              </p>
              <a
                href="https://www.futminna.edu.ng/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-block text-sm font-extrabold text-blue-800 underline decoration-2 underline-offset-4 hover:text-blue-950 dark:text-sky-300 dark:hover:text-sky-200"
              >
                Visit Official FUTMinna Website →
              </a>
            </div>
          </div>
        </div>
      </section>


      {/* CONTACT */}
      <section className="bg-slate-50 px-5 py-20 text-center">
        <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
          Need Assistance?
        </p>
        <h2 className="mt-4 text-3xl font-black text-blue-950">
          We Are Here to Help.
        </h2>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-slate-500">
          Have questions about accommodation, student services or getting
          started at FUTMinna? Contact Team Keh & Devine.
        </p>
        <a
          href="/contact"
          className="mt-8 inline-block rounded-lg bg-blue-900 px-8 py-4 text-sm font-bold text-white hover:bg-blue-800"
        >
          Contact Our Team →
        </a>
      </section>
    </main>
  );
}
