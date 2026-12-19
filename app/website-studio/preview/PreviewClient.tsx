
"use client";

import { useEffect, useState } from "react";

type WebsiteSection = {
  id: number;
  type: string;
  title: string;
  description: string;
  layout: string;
  images: unknown[];
};

type EditorDraft = {
  websiteName: string;
  headline: string;
  description: string;
  backgroundColor: string;
  primaryColor: string;
  previewMode: string;
  sections: WebsiteSection[];
};

type Project = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
  cloudId?: number;
};

const DATABASE_NAME = "team-keh-devine-website-studio";
const STORE_NAME = "website-drafts";
const PROJECTS_STORAGE_KEY = "team-keh-devine-website-projects";

function getDraftKey(projectId: string | null) {
  return projectId
    ? `website-project-${projectId}`
    : "current-website";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME);

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(new Error("Could not open the website drafts database."));
    };
  });
}

function loadWebsiteDraft(
  draftKey: string
): Promise<EditorDraft | null> {
  return new Promise(async (resolve, reject) => {
    try {
      const database = await openDatabase();

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.close();
        reject(new Error("The website drafts storage was not found."));
        return;
      }

      const transaction = database.transaction(
        STORE_NAME,
        "readonly"
      );

      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(draftKey);

      request.onsuccess = () => {
        database.close();
        resolve(request.result ?? null);
      };

      request.onerror = () => {
        database.close();
        reject(new Error("Could not load this website draft."));
      };
    } catch (error) {
      reject(error);
    }
  });
}

function getImageDetails(image: unknown): {
  src: string;
  alt: string;
} | null {
  if (typeof image === "string") {
    return {
      src: image,
      alt: "Website image",
    };
  }

  if (typeof image === "object" && image !== null) {
    const item = image as Record<string, unknown>;

    const src =
      item.src ??
      item.url ??
      item.dataUrl ??
      item.image ??
      item.preview;

    if (typeof src === "string") {
      return {
        src,
        alt:
          typeof item.alt === "string"
            ? item.alt
            : "Website image",
      };
    }
  }

  return null;
}

export default function WebsitePreviewPage() {
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPreview() {
      try {
        const params = new URLSearchParams(window.location.search);
        const currentProjectId = params.get("projectId");

        if (!active) return;
        setProjectId(currentProjectId);

        const draftKey = getDraftKey(currentProjectId);

        // Prefer the local IndexedDB draft.
        const savedDraft = await loadWebsiteDraft(draftKey);

        if (!active) return;

        if (savedDraft) {
          setDraft(savedDraft);
          return;
        }

        // Only use cloud recovery when no local draft exists.
        if (currentProjectId) {
          try {
            const storedProjects = localStorage.getItem(
              PROJECTS_STORAGE_KEY
            );

            const projects: Project[] = storedProjects
              ? JSON.parse(storedProjects)
              : [];

            const selectedProject = projects.find(
              (project) => project.id === currentProjectId
            );

            const cloudId = Number(selectedProject?.cloudId);

            if (Number.isSafeInteger(cloudId) && cloudId > 0) {
              const response = await fetch(`/api/websites/${cloudId}`, {
                cache: "no-store",
              });

              if (!response.ok) {
                throw new Error("Cloud website could not be retrieved.");
              }

              const result = await response.json();
              const content = result.website?.content;

              if (typeof content === "string" && content.length > 0) {
                const cloudDraft = JSON.parse(content) as EditorDraft;

                if (
                  typeof cloudDraft.websiteName === "string" &&
                  Array.isArray(cloudDraft.sections)
                ) {
                  if (!active) return;
                  setDraft(cloudDraft);
                  return;
                }
              }
            }
          } catch (cloudError) {
            console.error("Preview cloud recovery failed:", cloudError);
          }
        }

        setError(
          "No saved website draft was found. Open the Visual Editor and make sure your changes have been saved."
        );
      } catch (err) {
        console.error("Preview loading error:", err);

        if (active) {
          setError(
            "We couldn't load this website preview. Please return to the editor and try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPreview();

    return () => {
      active = false;
    };
  }, []);

  const websiteName = draft?.websiteName || "My Website";
  const backgroundColor = draft?.backgroundColor || "#ffffff";
  const primaryColor = draft?.primaryColor || "#1d4ed8";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-700" />
          <p className="font-medium text-slate-600">
            Loading your website preview...
          </p>
        </div>
      </main>
    );
  }

  if (error || !draft) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🌐</div>

          <h1 className="mb-3 text-2xl font-bold text-slate-900">
            Preview unavailable
          </h1>

          <p className="mb-7 text-sm leading-6 text-slate-600">
            {error || "This website preview is not available yet."}
          </p>

          <a
            href={
              projectId
                ? `/website-studio/editor?projectId=${encodeURIComponent(projectId)}`
                : "/website-studio"
            }
            className="inline-flex rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white transition hover:bg-blue-800"
          >
            Return to Website Editor
          </a>
        </div>
      </main>
    );
  }

  return (
    <main
      data-keep-light
      className="min-h-screen"
      style={{
        backgroundColor,
        color: "#1e293b",
      }}
    >
      {/* Preview toolbar */}
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {websiteName}
          </p>
          <p className="text-xs text-slate-500">
            Website Preview
          </p>
        </div>

        <a
          href={
            projectId
              ? `/website-studio/editor?projectId=${encodeURIComponent(projectId)}`
              : "/website-studio/editor"
          }
          className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: primaryColor }}
        >
          Back to Editor
        </a>
      </div>

      {/* Website content */}
      <div className="mx-auto w-full">
        {/* Main website hero */}
        <section
          className="px-6 py-24 text-center sm:py-32"
          style={{
            backgroundColor: primaryColor,
            color: "#ffffff",
          }}
        >
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] opacity-80">
            {websiteName}
          </p>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-tight sm:text-6xl">
            {draft.headline || "Welcome to Our Website"}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 opacity-90 sm:text-lg">
            {draft.description ||
              "Discover more about our business, services and what we offer."}
          </p>
        </section>

        {/* Website sections */}
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          {draft.sections?.length ? (
            <div className="space-y-16">
              {draft.sections.map((section) => {
                const images = Array.isArray(section.images)
                  ? section.images
                      .map(getImageDetails)
                      .filter(
                        (
                          image
                        ): image is {
                          src: string;
                          alt: string;
                        } => image !== null
                      )
                  : [];

                return (
                  <section
                    key={section.id}
                    className="overflow-hidden rounded-2xl"
                  >
                    <div className="mx-auto max-w-4xl py-5 text-center">
                      <p
                        className="mb-3 text-xs font-bold uppercase tracking-[0.2em]"
                        style={{ color: primaryColor }}
                      >
                        {section.type}
                      </p>

                      <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                        {section.title || section.type}
                      </h2>

                      {section.description && (
                        <p className="mx-auto mt-5 max-w-3xl whitespace-pre-line text-base leading-8 text-slate-600">
                          {section.description}
                        </p>
                      )}
                    </div>

                    {images.length > 0 && (
                      <div
                        className={`mt-8 grid gap-5 ${
                          images.length === 1
                            ? "grid-cols-1"
                            : images.length === 2
                              ? "grid-cols-1 sm:grid-cols-2"
                              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                        }`}
                      >
                        {images.map((image, index) => (
                          <div
                            key={`${section.id}-${index}`}
                            className="overflow-hidden rounded-xl bg-slate-100"
                          >
                            <img
                              src={image.src}
                              alt={image.alt}
                              className="h-64 w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center">
              <h2 className="text-2xl font-bold text-slate-900">
                Your website sections will appear here
              </h2>
              <p className="mt-3 text-slate-600">
                Return to the editor to add content to your website.
              </p>
            </div>
          )}
        </div>

        {/* Website footer */}
        <footer
          className="px-6 py-10 text-center text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <h2 className="text-xl font-bold">{websiteName}</h2>
          <p className="mt-2 text-sm opacity-80">
            Website created with Team Keh & Devine Website Studio.
          </p>
        </footer>
      </div>
    </main>
  );
}
