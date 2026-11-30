
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Project = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
  cloudId?: number;
};

const STORAGE_KEY = "team-keh-devine-website-projects";

const categories = [
  "Business & E-commerce",
  "Fashion & Clothing",
  "Food & Restaurant",
  "Portfolio & Personal Brand",
  "Education & Tutorials",
  "Events & Organisations",
  "Technology & Services",
  "Other",
];

const templates = [
  {
    name: "Modern Business",
    category: "Business & E-commerce",
    description: "A professional website for growing businesses.",
    icon: "🏢",
  },
  {
    name: "Fashion Store",
    category: "Fashion & Clothing",
    description: "Showcase clothing, collections and products.",
    icon: "👗",
  },
  {
    name: "Creative Portfolio",
    category: "Portfolio & Personal Brand",
    description: "Present your skills, projects and achievements.",
    icon: "🎨",
  },
  {
    name: "Food & Restaurant",
    category: "Food & Restaurant",
    description: "Display menus, services and contact details.",
    icon: "🍽️",
  },
];

export default function WebsiteStudioPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showCreator, setShowCreator] = useState(false);
  const [siteName, setSiteName] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [method, setMethod] = useState("Visual Builder");
  const [activeTab, setActiveTab] = useState("Overview");
  const [storageLoaded, setStorageLoaded] = useState(false);

  // Restore saved projects when the page opens.
  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem(STORAGE_KEY);

      if (savedProjects) {
        const parsedProjects = JSON.parse(savedProjects);

        if (Array.isArray(parsedProjects)) {
          setProjects(parsedProjects);
        }
      }
    } catch (error) {
      console.error("Could not load website projects:", error);
    } finally {
      setStorageLoaded(true);
    }
  }, []);

  // Merge database projects into the browser project list.
  useEffect(() => {
    if (!storageLoaded) return;

    let active = true;

    async function loadCloudProjects() {
      try {
        const response = await fetch("/api/websites", {
          method: "GET",
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.websites)) {
          throw new Error(result.message || "Could not load cloud websites.");
        }

        if (!active) return;

        setProjects((current) => {
          const merged = [...current];

          for (const website of result.websites) {
            const cloudId = Number(website.id);
            if (!Number.isSafeInteger(cloudId) || cloudId <= 0) continue;

            const existingIndex = merged.findIndex(
              (project) => project.cloudId === cloudId
            );

            const cloudProject: Project = {
              id: existingIndex >= 0 ? merged[existingIndex].id : `cloud-${cloudId}`,
              cloudId,
              name: String(website.name || "Untitled Website"),
              category: existingIndex >= 0 ? merged[existingIndex].category : "Other",
              method: existingIndex >= 0 ? merged[existingIndex].method : "Visual Builder",
              status: String(website.status || "DRAFT") === "ARCHIVED" ? "Archived" : "Draft",
              createdAt: website.createdAt || new Date().toISOString(),
            };

            if (existingIndex >= 0) {
              merged[existingIndex] = { ...merged[existingIndex], ...cloudProject };
            } else {
              merged.push(cloudProject);
            }
          }

          return merged;
        });
      } catch (error) {
        console.error("Cloud project loading failed:", error);
      }
    }

    loadCloudProjects();

    return () => {
      active = false;
    };
  }, [storageLoaded]);

  // Save projects whenever the list changes.
  useEffect(() => {
    if (!storageLoaded) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch (error) {
      console.error("Could not save website projects:", error);
    }
  }, [projects, storageLoaded]);

  // Create a local project, then attach its database record.
  const createProject = async () => {
    if (!siteName.trim()) return;

    const newProject: Project = {
      id: `website-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: siteName.trim(),
      category,
      method,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };

    setProjects((previous) => [...previous, newProject]);
    setSiteName("");
    setShowCreator(false);
    setActiveTab("My Websites");

    try {
      const response = await fetch("/api/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProject.name,
          description: newProject.category,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.website?.id) {
        throw new Error(result.message || "Cloud project creation failed.");
      }

      setProjects((previous) =>
        previous.map((item) =>
          item.id === newProject.id
            ? { ...item, cloudId: Number(result.website.id) }
            : item
        )
      );
    } catch (error) {
      console.error("Cloud project creation failed:", error);
      window.alert("The project was saved in this browser, but cloud creation failed. Please check your connection and try again.");
    }
  };

  // Rename locally and update the cloud record when available.
  const renameProject = async (project: Project) => {
    const newName = window.prompt(
      "Enter a new name for this website:",
      project.name
    );

    if (newName === null || !newName.trim()) return;

    const trimmedName = newName.trim();

    if (project.cloudId) {
      try {
        const response = await fetch(`/api/websites/${project.cloudId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Cloud rename failed.");
        }
      } catch (error) {
        console.error("Cloud rename failed:", error);
        window.alert("The website could not be renamed in the cloud. Your project name was not changed.");
        return;
      }
    }

    setProjects((previous) =>
      previous.map((item) =>
        item.id === project.id ? { ...item, name: trimmedName } : item
      )
    );
  };

  // Archive in the cloud before removing the local project card.
  const deleteProject = async (project: Project) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${project.name}"? Its cloud data will be preserved.`
    );

    if (!confirmed) return;

    if (project.cloudId) {
      try {
        const response = await fetch(`/api/websites/${project.cloudId}`, {
          method: "DELETE",
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Cloud archive failed.");
        }
      } catch (error) {
        console.error("Cloud archive failed:", error);
        window.alert("The website could not be archived in the cloud. It has been kept in your project list.");
        return;
      }
    }

    setProjects((previous) =>
      previous.filter((item) => item.id !== project.id)
    );
  };

  // Prepare the creator with a selected template.
  const chooseTemplate = (templateCategory: string) => {
    setCategory(templateCategory);
    setMethod("Visual Builder");
    setSiteName("");
    setShowCreator(true);
  };

  return (
    <main className="min-h-screen bg-[#F5F7FB] text-slate-900">
      {/* HERO */}
      <section className="bg-[#10264A] px-5 py-14 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-10 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="mb-4 text-xs font-bold uppercase tracking-[3px] text-blue-300">
                TEAM KEH & DEVINE
              </p>

              <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Welcome to Website Studio.
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
                Turn your ideas into professional websites. Build your
                business, showcase your talent and create your digital
                presence — all in one place.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowCreator(true)}
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#10264A] shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-blue-50 hover:shadow-xl"
                >
                  <span className="text-lg">+</span>
                  Create Your Website
                </button>

                <Link
                  href="/website-studio/editor"
                  className="inline-flex w-fit items-center justify-center rounded-xl border border-white/40 px-6 py-3.5 text-sm font-bold text-white transition duration-300 hover:-translate-y-1 hover:bg-white/10"
                >
                  Try Visual Editor
                  <span className="ml-2">→</span>
                </Link>
              </div>
            </div>

            <div className="hidden h-56 w-64 shrink-0 items-center justify-center rounded-3xl border border-white/15 bg-white/10 md:flex">
              <div className="text-center">
                <div className="text-6xl">🌐</div>

                <p className="mt-4 text-sm font-semibold text-blue-100">
                  Your Idea. Your Website.
                </p>

                <p className="mt-1 text-xs text-blue-200">
                  Your Digital World.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DASHBOARD */}
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        {/* NAVIGATION TABS */}
        <div className="mb-8 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {["Overview", "My Websites", "Templates"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === tab
                  ? "bg-[#10264A] text-white"
                  : "text-slate-500 hover:bg-white hover:text-[#10264A]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* LOADING STATE */}
        {!storageLoaded && (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <p className="font-semibold text-[#10264A]">
              Loading your website projects...
            </p>
          </div>
        )}

        {storageLoaded && (
          <>
            {/* OVERVIEW */}
            {activeTab === "Overview" && (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-black text-[#10264A]">
                    Your creative workspace
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    Everything you need to start building your online
                    presence.
                  </p>
                </div>

                {/* STATISTICS */}
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    {
                      label: "My Websites",
                      value: projects.length,
                      icon: "🌐",
                    },
                    {
                      label: "Published Websites",
                      value: projects.filter(
                        (project) => project.status === "Published"
                      ).length,
                      icon: "🚀",
                    },
                    {
                      label: "Websites in Draft",
                      value: projects.filter(
                        (project) => project.status === "Draft"
                      ).length,
                      icon: "📝",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-500">
                          {item.label}
                        </p>

                        <span className="text-2xl">{item.icon}</span>
                      </div>

                      <p className="mt-5 text-3xl font-black text-[#10264A]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* CREATION METHODS */}
                <div className="mt-10 grid gap-6 lg:grid-cols-2">
                  {/* AI CREATION */}
                  <div className="rounded-3xl border border-blue-100 bg-white p-7 shadow-sm transition duration-300 hover:shadow-lg">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                      ✨
                    </div>

                    <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                      AI ASSISTED
                    </p>

                    <h3 className="mt-3 text-xl font-black text-[#10264A]">
                      Build with AI
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      Describe the website you have in mind. Our planned AI
                      assistant will help you develop its structure, content
                      and design direction.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setMethod("AI Assisted");
                        setShowCreator(true);
                      }}
                      className="mt-6 rounded-xl bg-[#10264A] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-900"
                    >
                      Start with AI →
                    </button>
                  </div>

                  {/* VISUAL BUILDER */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:shadow-lg">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                      🎨
                    </div>

                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      VISUAL DESIGN
                    </p>

                    <h3 className="mt-3 text-xl font-black text-[#10264A]">
                      Build it yourself
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      Start with a template and customise your website using
                      the visual editor, with live desktop and mobile
                      previews.
                    </p>

                    <Link
                      href="/website-studio/editor"
                      className="mt-6 inline-flex rounded-xl border border-[#10264A] px-5 py-3 text-sm font-bold text-[#10264A] transition hover:bg-blue-50"
                    >
                      Open Visual Builder →
                    </Link>
                  </div>
                </div>

                {/* FEATURED TEMPLATES */}
                <div className="mt-12">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-black text-[#10264A]">
                        Explore website styles
                      </h2>

                      <p className="mt-2 text-sm text-slate-500">
                        Find a starting point for your next project.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("Templates")}
                      className="text-sm font-bold text-blue-700 hover:text-blue-900"
                    >
                      View all →
                    </button>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {templates.map((template) => (
                      <button
                        type="button"
                        key={template.name}
                        onClick={() => chooseTemplate(template.category)}
                        className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
                      >
                        <span className="text-4xl">{template.icon}</span>

                        <h3 className="mt-5 font-bold text-[#10264A]">
                          {template.name}
                        </h3>

                        <p className="mt-2 text-xs leading-6 text-slate-500">
                          {template.description}
                        </p>

                        <p className="mt-4 text-xs font-bold text-blue-700">
                          Choose template →
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* MY WEBSITES */}
            {activeTab === "My Websites" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-[#10264A]">
                      My Websites
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      Manage the website projects you create.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCreator(true)}
                    className="rounded-xl bg-[#10264A] px-5 py-3 text-sm font-bold text-white hover:bg-blue-900"
                  >
                    + New Website
                  </button>
                </div>

                {projects.length === 0 ? (
                  <div className="mt-10 rounded-3xl border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                    <div className="text-5xl">🌐</div>

                    <h3 className="mt-5 text-xl font-black text-[#10264A]">
                      Your digital journey starts here.
                    </h3>

                    <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                      You haven't created a website project yet. Start
                      building your first website today.
                    </p>

                    <button
                      type="button"
                      onClick={() => setShowCreator(true)}
                      className="mt-6 rounded-xl bg-[#10264A] px-6 py-3 font-bold text-white hover:bg-blue-900"
                    >
                      Create My First Website
                    </button>
                  </div>
                ) : (
                  <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                      <div
                        key={project.id}
                        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-3xl">🌐</span>

                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                            {project.status}
                          </span>
                        </div>

                        <h3 className="mt-5 break-words text-lg font-black text-[#10264A]">
                          {project.name}
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                          {project.category}
                        </p>

                        <p className="mt-3 text-xs text-slate-400">
                          Creation method: {project.method}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          Created:{" "}
                          {new Date(project.createdAt).toLocaleDateString()}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                          <Link
                            href={`/website-studio/editor?projectId=${encodeURIComponent(
                              project.id
                            )}`}
                            className="rounded-lg bg-[#10264A] px-3 py-3 text-center text-xs font-bold text-white transition hover:bg-blue-900"
                          >
                            Open Editor →
                          </Link>

                          <button
                            type="button"
                            onClick={() => renameProject(project)}
                            className="rounded-lg border border-slate-200 px-3 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                          >
                            ✏️ Rename
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteProject(project)}
                            className="col-span-2 rounded-lg border border-red-100 px-3 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
                          >
                            🗑️ Delete Project
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TEMPLATES TAB */}
            {activeTab === "Templates" && (
              <div>
                <h2 className="text-2xl font-black text-[#10264A]">
                  Template Library
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Choose a website category to begin your design.
                </p>

                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {templates.map((template) => (
                    <div
                      key={template.name}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex h-32 items-center justify-center rounded-xl bg-slate-100 text-5xl">
                        {template.icon}
                      </div>

                      <h3 className="mt-5 font-bold text-[#10264A]">
                        {template.name}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {template.description}
                      </p>

                      <button
                        type="button"
                        onClick={() => chooseTemplate(template.category)}
                        className="mt-5 w-full rounded-xl bg-[#10264A] px-4 py-3 text-sm font-bold text-white hover:bg-blue-900"
                      >
                        Use This Template
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* CREATE WEBSITE MODAL */}
      {showCreator && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                  WEBSITE STUDIO
                </p>

                <h2 className="mt-2 text-2xl font-black text-[#10264A]">
                  Start a new website
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowCreator(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200"
              >
                ×
              </button>
            </div>

            {/* WEBSITE NAME */}
            <div className="mt-7">
              <label
                htmlFor="siteName"
                className="text-sm font-bold text-slate-700"
              >
                What should we call your website?
              </label>

              <input
                id="siteName"
                value={siteName}
                onChange={(event) => setSiteName(event.target.value)}
                placeholder="e.g. Anthony Fashion House"
                onKeyDown={(event) => {
                  if (event.key === "Enter") createProject();
                }}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* WEBSITE CATEGORY */}
            <div className="mt-5">
              <label
                htmlFor="siteCategory"
                className="text-sm font-bold text-slate-700"
              >
                Choose a website category
              </label>

              <select
                id="siteCategory"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm outline-none focus:border-blue-500"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* CREATION METHOD */}
            <div className="mt-5">
              <label className="text-sm font-bold text-slate-700">
                Choose your creation method
              </label>

              <div className="mt-3 grid grid-cols-2 gap-3">
                {["AI Assisted", "Visual Builder"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => setMethod(item)}
                    className={`rounded-xl border p-4 text-left transition ${
                      method === item
                        ? "border-blue-600 bg-blue-50 text-[#10264A]"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-xl">
                      {item === "AI Assisted" ? "✨" : "🎨"}
                    </span>

                    <p className="mt-2 text-xs font-bold">{item}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* CREATE PROJECT */}
            <button
              type="button"
              onClick={createProject}
              disabled={!siteName.trim()}
              className="mt-7 w-full rounded-xl bg-[#10264A] px-5 py-4 text-sm font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Create Website Project →
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-slate-400">
              Your project list is saved in this browser. Cloud saving and
              website publishing will be connected in a later development
              stage.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
