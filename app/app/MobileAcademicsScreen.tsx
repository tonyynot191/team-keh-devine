"use client";


import Link from "next/link";
import { Suspense } from "react";
import CoursesExplorer from "@/components/academics/CoursesExplorer";
import AcademicResourceLibrary from "@/components/academics/AcademicResourceLibrary";

const academicCategories = [
  {
    icon: "📚",
    title: "Lecture Materials",
    description:
      "Access organised lecture notes, learning materials and useful academic resources.",
    tag: "Learning Resources",
    href: "/app/academics?category=LECTURE_MATERIAL#resource-library",
  },
  {
    icon: "📝",
    title: "CBT Practice",
    description:
      "Explore revision resources while interactive CBT practice is being prepared.",
    tag: "Exam Preparation",
    href: "#examinations",
  },
  {
    icon: "🎓",
    title: "Courses & Departments",
    description:
      "Find learning materials using department, course and academic-level filters.",
    tag: "Academic Information",
    href: "#courses",
  },
  {
    icon: "📖",
    title: "Study Guides",
    description:
      "Browse published study guides and learning resources shared by the academic team.",
    tag: "Study Support",
    href: "/app/academics?category=STUDY_GUIDE#resource-library",
  },
  {
    icon: "📋",
    title: "Past Questions",
    description:
      "Browse published past-question resources for revision and exam preparation.",
    tag: "Revision",
    href: "/app/academics?category=PAST_QUESTION#resource-library",
  },
  {
    icon: "📅",
    title: "Academic Updates",
    description:
      "Stay informed about important academic information and university-related updates.",
    tag: "Student Information",
    href: "/announcements",
  },
];

const studySteps = [
  {
    number: "01",
    title: "Find your course",
    description:
      "Identify your course, department and academic level.",
  },
  {
    number: "02",
    title: "Access learning materials",
    description:
      "Explore available notes, guides and revision resources.",
  },
  {
    number: "03",
    title: "Practise and revise",
    description:
      "Strengthen your understanding through practice and revision.",
  },
  {
    number: "04",
    title: "Stay informed",
    description:
      "Follow important academic updates and announcements.",
  },
];

export default function AcademicsPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#10264A]">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">

          <div>

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-100">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Team Keh & Devine Academic Hub
            </div>

            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Academic Journey,
              <span className="text-blue-300"> Made Easier.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-blue-100/80 sm:text-lg">
              Discover learning resources, examination preparation,
              academic information and study support designed to
              help you navigate university life.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">

              <a
                href="#resources"
                className="academic-dark-cta rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-blue-950 transition hover:bg-blue-50"
              >
                Explore Resources →
              </a>

              <Link
                href="/contact"
                className="rounded-xl border border-white/30 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Request Academic Support
              </Link>

            </div>

            <div className="mt-12 flex flex-wrap gap-8 border-t border-white/15 pt-8">

              <div>
                <p className="text-2xl font-black text-white">01</p>
                <p className="mt-1 text-xs text-blue-200">
                  Academic destination
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-white">24/7</p>
                <p className="mt-1 text-xs text-blue-200">
                  Website access
                </p>
              </div>

              <div>
                <p className="text-2xl font-black text-white">All</p>
                <p className="mt-1 text-xs text-blue-200">
                  Student levels
                </p>
              </div>

            </div>

          </div>

          {/* ACADEMIC DASHBOARD VISUAL */}
          <div className="relative mx-auto w-full max-w-lg">

            <div className="rounded-[30px] border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-xl sm:p-5">

              <div className="rounded-[24px] bg-white p-6 sm:p-8">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-[2px] text-blue-700">
                      Academic Centre
                    </p>

                    <h2 className="mt-2 text-2xl font-black text-blue-950">
                      Learn. Practise. Excel.
                    </h2>
                  </div>

                  <span className="text-4xl">🎓</span>

                </div>

                <div className="mt-7 space-y-3">

                  {[
                    ["📚", "Learning Materials", "Explore academic resources"],
                    ["📝", "CBT Practice", "Interactive tests coming soon"],
                    ["🎯", "Study Support", "Build better study habits"],
                  ].map(([icon, title, description]) => (

                    <div
                      key={title}
                      className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:bg-blue-50"
                    >

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
                        {icon}
                      </div>

                      <div>
                        <p className="text-sm font-extrabold text-blue-950">
                          {title}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {description}
                        </p>
                      </div>

                      <span className="ml-auto text-blue-700">↗</span>

                    </div>

                  ))}

                </div>

                <div className="mt-5 rounded-2xl bg-[#172B61] p-5 text-white">

                  <p className="text-xs font-bold uppercase tracking-[2px] text-blue-200">
                    Your academic success
                  </p>

                  <h3 className="mt-3 text-xl font-black">
                    Start learning today.
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-blue-100/75">
                    Make every learning opportunity count.
                  </p>

                </div>

              </div>
            </div>

            <div className="absolute -bottom-5 -left-3 rounded-2xl bg-white px-5 py-4 shadow-xl sm:-left-6">
              <p className="text-sm font-black text-blue-950">
                Knowledge is power.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Keep learning. Keep growing.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ACADEMIC CATEGORIES */}
      <section
        id="resources"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 lg:px-8"
      >

        <div className="mx-auto mb-14 max-w-2xl text-center">

          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            Explore the Academic Hub
          </p>

          <h2 className="mt-4 text-3xl font-black text-blue-950 sm:text-4xl">
            Everything for Your Learning Journey
          </h2>

          <p className="mt-5 leading-7 text-slate-500">
            Explore different areas of academic support and discover
            resources designed to make learning more organised.
          </p>

        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {academicCategories.map((category) => (

            <Link
              key={category.title}
              href={category.href}
              className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
            >

              <div className="flex items-center justify-between">

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl transition group-hover:bg-blue-100">
                  {category.icon}
                </div>

                <span className="text-lg text-blue-700 transition group-hover:translate-x-1">
                  ↗
                </span>

              </div>

              <p className="mt-6 text-[10px] font-extrabold uppercase tracking-[1.5px] text-blue-700">
                {category.tag}
              </p>

              <h3 className="mt-2 text-lg font-extrabold text-blue-950">
                {category.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {category.description}
              </p>

              <p className="mt-6 text-sm font-bold text-blue-800">
                Explore section →
              </p>

            </Link>

          ))}

        </div>
      </section>

      <CoursesExplorer basePath="/app/academics" />
      <Suspense
        fallback={
          <div className="bg-slate-50 px-5 py-20 lg:px-8">
            <div className="mx-auto max-w-7xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
                Student resource library
              </p>
              <p className="mt-3 text-sm font-semibold text-slate-500">
                Loading academic resources…
              </p>
            </div>
          </div>
        }
      >
        <AcademicResourceLibrary />
      </Suspense>

      {/* DEPARTMENTS SECTION */}
      <section
        id="departments"
        className="scroll-mt-24 bg-slate-50 py-24"
      >

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-2 lg:px-8">

          <div>

            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Organised Learning
            </p>

            <h2 className="mt-4 text-3xl font-black leading-tight text-blue-950 sm:text-4xl">
              Find Resources Relevant to Your Course.
            </h2>

            <p className="mt-6 leading-8 text-slate-600">
              The student resource library is live. You can narrow published
              materials by department, course, academic level and semester.
            </p>

            <p className="mt-4 leading-8 text-slate-600">
              If a course or resource is missing, let the academic team know
              so it can be reviewed and added.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="#resource-library"
                className="inline-flex rounded-xl bg-blue-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Browse Course Resources →
              </Link>
              <Link
                href="/contact"
                className="inline-flex rounded-xl border border-blue-200 px-7 py-4 text-sm font-bold text-blue-900 transition hover:bg-blue-50"
              >
                Request a Resource
              </Link>
            </div>

          </div>

          <div className="rounded-3xl bg-[#10264A] p-8 text-white sm:p-10">

            <div className="text-5xl">🏛️</div>

            <h3 className="mt-7 text-2xl font-black">
              Your Department. Your Courses. Your Resources.
            </h3>

            <p className="mt-5 leading-7 text-blue-100/75">
              Our goal is to make academic information easier to
              organise, access and navigate for students across
              different levels and departments.
            </p>

            <div className="mt-8 border-t border-white/20 pt-6">

              <p className="text-sm font-bold">
                TEAM KEH & DEVINE
              </p>

              <p className="mt-2 text-xs text-blue-200">
                Academic resources and student support.
              </p>

            </div>

          </div>

        </div>
      </section>

      {/* EXAMINATION PREPARATION */}
      <section
        id="examinations"
        className="scroll-mt-24 mx-auto max-w-7xl px-5 py-24 lg:px-8"
      >

        <div className="rounded-[30px] bg-blue-950 p-8 text-white sm:p-12 lg:p-16">

          <div className="grid items-center gap-10 lg:grid-cols-2">

            <div>

              <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-300">
                Prepare With Confidence
              </p>

              <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
                Make Your Examination Preparation Count.
              </h2>

              <p className="mt-6 leading-8 text-blue-100/75">
                Browse published past questions and study guides in the resource
                library. Interactive CBT practice tests are not available yet;
                they will be introduced separately when that feature is ready.
              </p>

              <Link
                href="/app/academics?category=PAST_QUESTION#resource-library"
                className="academic-dark-cta mt-8 inline-flex rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-blue-950 transition hover:bg-blue-50"
              >
                Browse Past Questions →
              </Link>

            </div>

            <div className="grid grid-cols-2 gap-4">

              {[
                ["📝", "Practice Questions"],
                ["📖", "Revision Guides"],
                ["🎯", "Exam Preparation"],
                ["💡", "Learning Support"],
              ].map(([icon, title]) => (

                <div
                  key={title}
                  className="rounded-2xl border border-white/10 bg-white/10 p-5 transition duration-300 hover:-translate-y-1 hover:bg-white/15 sm:p-6"
                >

                  <span className="text-3xl">{icon}</span>

                  <p className="mt-4 text-sm font-bold">
                    {title}
                  </p>

                </div>

              ))}

            </div>

          </div>
        </div>
      </section>

      {/* STUDY SUPPORT */}
      <section
        id="study-support"
        className="scroll-mt-24 bg-slate-50 py-24"
      >

        <div className="mx-auto max-w-7xl px-5 lg:px-8">

          <div className="mx-auto mb-14 max-w-2xl text-center">

            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Learn More Effectively
            </p>

            <h2 className="mt-4 text-3xl font-black text-blue-950 sm:text-4xl">
              A Better Approach to Studying
            </h2>

            <p className="mt-5 leading-7 text-slate-500">
              Develop a consistent approach to learning and make
              your academic activities more organised.
            </p>

          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

            {studySteps.map((step) => (

              <div
                key={step.number}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >

                <p className="text-3xl font-black text-blue-200">
                  {step.number}
                </p>

                <h3 className="mt-5 text-lg font-extrabold text-blue-950">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {step.description}
                </p>

              </div>

            ))}

          </div>
        </div>
      </section>

      {/* OFFICIAL UNIVERSITY INFORMATION */}
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">

        <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 md:flex-row md:items-center">

          <div className="max-w-2xl">

            <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
              Stay Connected
            </p>

            <h2 className="mt-4 text-2xl font-black text-blue-950 sm:text-3xl">
              Need Official FUTMinna Information?
            </h2>

            <p className="mt-4 leading-7 text-slate-500">
              Visit the university's official website for verified
              institutional information, announcements and notices.
            </p>

          </div>

          <a
            href="https://www.futminna.edu.ng/"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-blue-900 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-800"
          >
            Visit FUTMinna Website ↗
          </a>

        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-[#10264A] px-5 py-20 text-center">

        <div className="mx-auto max-w-3xl">

          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-300">
            Team Keh & Devine
          </p>

          <h2 className="mt-5 text-3xl font-black text-white sm:text-4xl">
            Your Academic Journey Deserves the Right Support.
          </h2>

          <p className="mt-5 leading-8 text-blue-100/75">
            Have a question, need academic information or want to
            request a learning resource? Our team is ready to help.
          </p>

          <Link
            href="/contact"
            className="academic-dark-cta mt-8 inline-flex rounded-xl bg-white px-8 py-4 text-sm font-extrabold text-blue-950 transition hover:bg-blue-50"
          >
            Contact Our Team →
          </Link>

        </div>
      </section>

    </main>
  );
}
