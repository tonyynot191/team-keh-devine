
"use client";

import { useState } from "react";

export default function AIWebsiteBuilderPage() {
  const [businessName, setBusinessName] = useState("");
  const [websiteType, setWebsiteType] = useState("Business Website");
  const [description, setDescription] = useState("");
  const [style, setStyle] = useState("Modern & Professional");
  const [primaryColor, setPrimaryColor] = useState("#1d4ed8");
  const [pages, setPages] = useState<string[]>([
    "Home",
    "About",
    "Services",
    "Contact",
  ]);
  const [message, setMessage] = useState("");

  const availablePages = [
    "Home",
    "About",
    "Services",
    "Products",
    "Gallery",
    "Portfolio",
    "Testimonials",
    "Contact",
    "Blog",
  ];

  function togglePage(page: string) {
    setPages((current) =>
      current.includes(page)
        ? current.filter((item) => item !== page)
        : [...current, page]
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!businessName.trim() || !description.trim()) {
      setMessage("Please enter your website name and description.");
      return;
    }

    if (pages.length === 0) {
      setMessage("Please select at least one website section.");
      return;
    }

    setMessage(
      "Your website brief is ready. The AI generation engine will be connected in the next development stage."
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-10">
          <a
            href="/website-studio"
            className="mb-5 inline-flex items-center text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            ← Back to Website Studio
          </a>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800">
                <span>✦</span>
                AI WEBSITE BUILDER
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Build a Website with AI
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                Describe your idea and choose your preferred design.
                Our AI Builder will help turn your description into a
                website you can customise.
              </p>
            </div>

            <div className="hidden h-20 w-20 items-center justify-center rounded-3xl bg-blue-700 text-4xl text-white shadow-lg sm:flex">
              ✦
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">

          {/* Builder Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
          >
            {/* Website name */}
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-800">
                Website or Business Name
              </label>

              <input
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="e.g. Sparkle Hub Global"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>

            {/* Website type */}
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-800">
                What type of website do you want?
              </label>

              <select
                value={websiteType}
                onChange={(event) => setWebsiteType(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600"
              >
                <option>Business Website</option>
                <option>Online Store / E-commerce</option>
                <option>Portfolio Website</option>
                <option>Personal Website</option>
                <option>Restaurant Website</option>
                <option>Fashion Website</option>
                <option>Educational Website</option>
                <option>Blog / News Website</option>
                <option>Real Estate Website</option>
                <option>Event Website</option>
                <option>Other</option>
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-800">
                Describe the website you want
              </label>

              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe your business, what you offer, who your customers are, and what you want visitors to do on your website..."
                rows={7}
                className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm leading-7 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                required
              />

              <p className="mt-2 text-xs text-slate-500">
                The more details you provide, the better the AI can
                understand your website idea.
              </p>
            </div>

            {/* Design style */}
            <div>
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Preferred Design Style
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Modern & Professional",
                  "Minimal & Clean",
                  "Luxury & Elegant",
                  "Creative & Colourful",
                  "Corporate",
                  "Bold & Contemporary",
                ].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setStyle(item)}
                    className={`rounded-xl border p-4 text-left text-sm font-semibold transition ${
                      style === item
                        ? "border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700"
                        : "border-slate-200 text-slate-700 hover:border-blue-300"
                    }`}
                  >
                    <span className="mr-2">
                      {style === item ? "●" : "○"}
                    </span>
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary colour */}
            <div>
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Preferred Primary Colour
              </label>

              <div className="flex flex-wrap items-center gap-4">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(event) => setPrimaryColor(event.target.value)}
                  className="h-12 w-16 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                />

                <span className="text-sm font-medium text-slate-600">
                  {primaryColor.toUpperCase()}
                </span>

                <div
                  className="h-9 w-9 rounded-full border border-slate-200"
                  style={{ backgroundColor: primaryColor }}
                />
              </div>
            </div>

            {/* Website sections */}
            <div>
              <label className="mb-3 block text-sm font-bold text-slate-800">
                Which sections should your website contain?
              </label>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {availablePages.map((page) => (
                  <label
                    key={page}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition ${
                      pages.includes(page)
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 text-slate-600 hover:border-blue-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={pages.includes(page)}
                      onChange={() => togglePage(page)}
                      className="accent-blue-700"
                    />
                    {page}
                  </label>
                ))}
              </div>
            </div>

            {/* Message */}
            {message && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-800">
                {message}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="w-full rounded-xl bg-blue-700 px-6 py-4 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            >
              ✦ Prepare My Website Brief
            </button>

            <p className="text-center text-xs text-slate-500">
              Your website will be editable in the Visual Website Editor.
            </p>
          </form>

          {/* Information Panel */}
          <aside className="space-y-5">
            <div className="rounded-3xl bg-slate-900 p-6 text-white">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-2xl">
                ✦
              </div>

              <h2 className="text-xl font-bold">
                Your idea. Your website.
              </h2>

              <p className="mt-3 text-sm leading-7 text-slate-300">
                Tell the AI what you want to build. It will help
                generate your website structure, content and design.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold text-slate-900">
                How it will work
              </h3>

              <div className="mt-5 space-y-5">
                {[
                  {
                    number: "01",
                    title: "Describe your idea",
                    detail: "Explain the website you want to create.",
                  },
                  {
                    number: "02",
                    title: "AI generates your design",
                    detail: "AI creates your website structure and content.",
                  },
                  {
                    number: "03",
                    title: "Customise your website",
                    detail: "Open the generated design in Visual Editor.",
                  },
                  {
                    number: "04",
                    title: "Preview and publish",
                    detail: "Review your website before publishing it.",
                  },
                ].map((item) => (
                  <div key={item.number} className="flex gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xs font-extrabold text-blue-800">
                      {item.number}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-900">
                Development notice
              </p>
              <p className="mt-2 text-xs leading-6 text-amber-800">
                The AI generation engine has not been connected yet.
                This first stage collects the website requirements.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
