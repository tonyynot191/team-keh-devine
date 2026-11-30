"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

type SectionType =
  | "Hero"
  | "About"
  | "Services"
  | "Products"
  | "Gallery"
  | "Testimonials"
  | "Contact"
  | "Custom";

type WebsiteSection = {
  id: number;
  type: SectionType;
  title: string;
  description: string;
  layout: string;
  images: string[];
};

type StockImage = {
  id: number;
  url: string;
  title: string;
  category: string;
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

type WebsiteProject = {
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
const LEGACY_DRAFT_KEY = "current-website";
const PROJECTS_STORAGE_KEY = "team-keh-devine-website-projects";

function getDraftKey(projectId: string | null) {
  return projectId
    ? `website-project-${projectId}`
    : LEGACY_DRAFT_KEY;
}

const stockImages: StockImage[] = [
  {
    id: 1,
    url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900",
    title: "Fashion Collection",
    category: "Fashion",
  },
  {
    id: 2,
    url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900",
    title: "Luxury Watch",
    category: "Products",
  },
  {
    id: 3,
    url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
    title: "Sports Shoe",
    category: "Fashion",
  },
  {
    id: 4,
    url: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900",
    title: "Business Meeting",
    category: "Business",
  },
  {
    id: 5,
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900",
    title: "Restaurant Interior",
    category: "Food",
  },
  {
    id: 6,
    url: "https://images.unsplash.com/photo-1503606901893-998e9408b38c?w=900",
    title: "Modern Interior",
    category: "Interior",
  },
  {
    id: 7,
    url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900",
    title: "Nature Landscape",
    category: "Nature",
  },
  {
    id: 8,
    url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900",
    title: "Workspace",
    category: "Business",
  },
  {
    id: 9,
    url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=900",
    title: "Modern Kitchen",
    category: "Interior",
  },
  {
    id: 10,
    url: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900",
    title: "Fresh Produce",
    category: "Food",
  },
  {
    id: 11,
    url: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900",
    title: "Fashion Model",
    category: "Fashion",
  },
  {
    id: 12,
    url: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900",
    title: "Office Space",
    category: "Business",
  },
];

const sectionOptions: {
  type: SectionType;
  icon: string;
  description: string;
}[] = [
  { type: "Hero", icon: "✨", description: "Website introduction" },
  { type: "About", icon: "👋", description: "Your business story" },
  { type: "Services", icon: "🛠️", description: "Services you provide" },
  { type: "Products", icon: "🛍️", description: "Products you sell" },
  { type: "Gallery", icon: "🖼️", description: "Images and photographs" },
  { type: "Testimonials", icon: "⭐", description: "Customer reviews" },
  { type: "Contact", icon: "📞", description: "Contact information" },
  { type: "Custom", icon: "➕", description: "Your own content" },
];

const layoutOptions: Record<
  SectionType,
  { value: string; label: string }[]
> = {
  Hero: [
    { value: "centered", label: "Centered Hero" },
    { value: "split", label: "Split Hero" },
    { value: "minimal", label: "Minimal Hero" },
  ],
  About: [
    { value: "split", label: "Image Left, Text Right" },
    { value: "reverse", label: "Text Left, Image Right" },
    { value: "centered", label: "Centered Content" },
  ],
  Services: [
    { value: "grid", label: "Three-Column Grid" },
    { value: "list", label: "Vertical List" },
    { value: "cards", label: "Horizontal Cards" },
  ],
  Products: [
    { value: "grid", label: "Product Grid" },
    { value: "cards", label: "Product Cards" },
    { value: "list", label: "Product List" },
  ],
  Gallery: [
    { value: "grid", label: "Equal Image Grid" },
    { value: "masonry", label: "Masonry Gallery" },
    { value: "cards", label: "Large Image Cards" },
  ],
  Testimonials: [
    { value: "cards", label: "Review Cards" },
    { value: "grid", label: "Review Grid" },
    { value: "centered", label: "Featured Review" },
  ],
  Contact: [
    { value: "split", label: "Details and Form" },
    { value: "centered", label: "Centered Contact" },
    { value: "cards", label: "Contact Information Cards" },
  ],
  Custom: [
    { value: "centered", label: "Centered Content" },
    { value: "split", label: "Split Content" },
    { value: "grid", label: "Grid Layout" },
  ],
};

const initialSections: WebsiteSection[] = [
  {
    id: 1,
    type: "About",
    title: "About Us",
    description:
      "Tell visitors about your business, your story and what makes you different.",
    layout: "split",
    images: [],
  },
  {
    id: 2,
    type: "Services",
    title: "Our Services",
    description:
      "Showcase the products and services that your business offers.",
    layout: "grid",
    images: [],
  },
  {
    id: 3,
    type: "Contact",
    title: "Contact Us",
    description:
      "Give visitors a simple way to get in touch with your business.",
    layout: "split",
    images: [],
  },
];

const sectionDefaults: Record<
  SectionType,
  { title: string; description: string; layout: string }
> = {
  Hero: {
    title: "Welcome to Our Website",
    description: "Introduce your business with a powerful message.",
    layout: "centered",
  },
  About: {
    title: "About Us",
    description: "Tell visitors about your business and your story.",
    layout: "split",
  },
  Services: {
    title: "Our Services",
    description: "Showcase the services your business provides.",
    layout: "grid",
  },
  Products: {
    title: "Our Products",
    description: "Explore our quality products.",
    layout: "grid",
  },
  Gallery: {
    title: "Our Gallery",
    description: "Explore photographs and highlights of our business.",
    layout: "grid",
  },
  Testimonials: {
    title: "What Our Customers Say",
    description: "Discover what our customers think about us.",
    layout: "cards",
  },
  Contact: {
    title: "Contact Us",
    description: "We would love to hear from you.",
    layout: "split",
  },
  Custom: {
    title: "New Section",
    description: "Add your own content here.",
    layout: "centered",
  },
};

/* -------------------------------------------------------
   INDEXEDDB AUTOMATIC SAVING
------------------------------------------------------- */

function openDraftDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("Browser storage is not available."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => {
      reject(request.error || new Error("Could not open draft storage."));
    };
  });
}

async function loadWebsiteDraft(
  draftKey: string
): Promise<EditorDraft | null> {
  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(draftKey);

    request.onsuccess = () => {
      resolve(request.result ?? null);
      database.close();
    };

    request.onerror = () => {
      reject(request.error || new Error("Could not load your draft."));
      database.close();
    };
  });
}

async function saveWebsiteDraft(
  draft: EditorDraft,
  draftKey: string
): Promise<void> {
  const database = await openDraftDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put(draft, draftKey);

    transaction.oncomplete = () => {
      database.close();
      resolve();
    };

    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not save your draft."));
    };

    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("Draft saving was interrupted."));
    };
  });
}

/* -------------------------------------------------------
   WEBSITE EDITOR
------------------------------------------------------- */

export default function WebsiteEditorPage() {
  const [websiteName, setWebsiteName] = useState("My Business");

  const [headline, setHeadline] = useState("Welcome to My Website");

  const [description, setDescription] = useState(
    "We help our customers discover quality products and excellent services."
  );

  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [primaryColor, setPrimaryColor] = useState("#10264A");
  const [previewMode, setPreviewMode] = useState("Desktop");

  const [sections, setSections] =
    useState<WebsiteSection[]>(initialSections);

  const [newSectionType, setNewSectionType] =
    useState<SectionType>("About");

  const [expandedSection, setExpandedSection] =
    useState<number | null>(1);

  const [showSectionLibrary, setShowSectionLibrary] = useState(false);

  // Project and draft identification
  const [projectId, setProjectId] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [cloudId, setCloudId] = useState<number | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    "idle" | "syncing" | "saved" | "error"
  >("idle");

  // Image library state
  const [imagePickerSection, setImagePickerSection] =
    useState<number | null>(null);

  const [imageTab, setImageTab] = useState<"stock" | "upload">("stock");
  const [stockSearch, setStockSearch] = useState("");
  const [stockCategory, setStockCategory] = useState("All");

  // Automatic saving state
  const [saveStatus, setSaveStatus] = useState<
    "loading" | "saving" | "saved" | "error"
  >("loading");

  const [draftLoaded, setDraftLoaded] = useState(false);

  /* -------------------------------------------------------
     RESTORE THE CORRECT PROJECT DRAFT
  ------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function restoreDraft() {
      try {
        const params = new URLSearchParams(window.location.search);
        const currentProjectId = params.get("projectId");

        if (!active) return;

        setProjectId(currentProjectId);

        const currentDraftKey = getDraftKey(currentProjectId);

        setDraftKey(currentDraftKey);

        // Retrieve the selected project from dashboard storage.
        let selectedCloudId: number | null = null;

        if (currentProjectId) {
          try {
            const storedProjects = localStorage.getItem(
              PROJECTS_STORAGE_KEY
            );

            if (storedProjects) {
              const projects: WebsiteProject[] = JSON.parse(storedProjects);

              const selectedProject = projects.find(
                (project) => project.id === currentProjectId
              );

              if (selectedProject && active) {
                setWebsiteName(selectedProject.name);

                const parsedCloudId = Number(selectedProject.cloudId);

                if (
                  Number.isSafeInteger(parsedCloudId) &&
                  parsedCloudId > 0
                ) {
                  selectedCloudId = parsedCloudId;
                  setCloudId(parsedCloudId);
                }
              }
            }
          } catch (error) {
            console.error("Could not retrieve project details:", error);
          }
        }

        // Always prefer this browser's local draft.
        const draft = await loadWebsiteDraft(currentDraftKey);

        if (!active) return;

        if (draft) {
          setWebsiteName(draft.websiteName);
          setHeadline(draft.headline);
          setDescription(draft.description);
          setBackgroundColor(draft.backgroundColor);
          setPrimaryColor(draft.primaryColor);
          setPreviewMode(draft.previewMode);
          setSections(draft.sections);
        } else if (selectedCloudId) {
          // Recover from the cloud only when no local draft exists.
          try {
            const response = await fetch(
              `/api/websites/${selectedCloudId}`,
              { cache: "no-store" }
            );

            if (!response.ok) {
              throw new Error("Cloud draft could not be retrieved.");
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

                setWebsiteName(cloudDraft.websiteName);
                setHeadline(cloudDraft.headline || "");
                setDescription(cloudDraft.description || "");
                setBackgroundColor(cloudDraft.backgroundColor || "#ffffff");
                setPrimaryColor(cloudDraft.primaryColor || "#1d4ed8");
                setPreviewMode(cloudDraft.previewMode || "desktop");
                setSections(cloudDraft.sections);
                setCloudSyncStatus("saved");
              }
            }
          } catch (error) {
            console.error("Cloud draft recovery failed:", error);
            if (active) setCloudSyncStatus("error");
          }
        }

        if (active) setSaveStatus("saved");        setSaveStatus("saved");
      } catch (error) {
        console.error("Draft recovery failed:", error);

        if (active) {
          setSaveStatus("error");
        }
      } finally {
        if (active) {
          setDraftLoaded(true);
        }
      }
    }

    restoreDraft();

    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
     AUTOMATICALLY SAVE CHANGES TO THE CURRENT PROJECT
  ------------------------------------------------------- */

  useEffect(() => {
    if (!draftLoaded || !draftKey) return;

    const draft: EditorDraft = {
      websiteName,
      headline,
      description,
      backgroundColor,
      primaryColor,
      previewMode,
      sections,
    };

    setSaveStatus("saving");

    const saveTimer = window.setTimeout(async () => {
      try {
        // Local IndexedDB is always saved first.
        await saveWebsiteDraft(draft, draftKey);
        setSaveStatus("saved");

        // Then synchronize the same draft to PostgreSQL.
        if (cloudId) {
          setCloudSyncStatus("syncing");

          try {
            const response = await fetch(`/api/websites/${cloudId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                content: JSON.stringify(draft),
              }),
            });

            if (!response.ok) {
              const result = await response.json().catch(() => null);
              throw new Error(
                result?.message || "Cloud synchronization failed."
              );
            }

            setCloudSyncStatus("saved");
          } catch (cloudError) {
            console.error("Cloud synchronization failed:", cloudError);
            setCloudSyncStatus("error");
            // The local draft remains safely saved.
          }
        } else {
          setCloudSyncStatus("idle");
        }
      } catch (error) {
        console.error("Automatic local saving failed:", error);
        setSaveStatus("error");
      }
    }, 700);

    return () => window.clearTimeout(saveTimer);
  }, [
    draftLoaded,
    draftKey,
    cloudId,
    websiteName,
    headline,
    description,
    backgroundColor,
    primaryColor,
    previewMode,
    sections,
  ]);

  /* -------------------------------------------------------
     FILTER STOCK IMAGES
  ------------------------------------------------------- */

  const filteredStockImages = useMemo(() => {
    return stockImages.filter((image) => {
      const matchesSearch =
        image.title.toLowerCase().includes(stockSearch.toLowerCase()) ||
        image.category.toLowerCase().includes(stockSearch.toLowerCase());

      const matchesCategory =
        stockCategory === "All" || image.category === stockCategory;

      return matchesSearch && matchesCategory;
    });
  }, [stockSearch, stockCategory]);

  /* -------------------------------------------------------
     SECTION MANAGEMENT
  ------------------------------------------------------- */

  const createSection = (type: SectionType) => {
    const newSection: WebsiteSection = {
      id: Date.now(),
      type,
      ...sectionDefaults[type],
      images: [],
    };

    setSections((previous) => [...previous, newSection]);
    setExpandedSection(newSection.id);
    setShowSectionLibrary(false);
  };

  const updateSection = (
    id: number,
    field: "title" | "description" | "layout",
    value: string
  ) => {
    setSections((previous) =>
      previous.map((section) =>
        section.id === id ? { ...section, [field]: value } : section
      )
    );
  };

  const addImagesToSection = (id: number, images: string[]) => {
    setSections((previous) =>
      previous.map((section) =>
        section.id === id
          ? {
              ...section,
              images: [...section.images, ...images],
            }
          : section
      )
    );
  };

  const removeSectionImage = (id: number, imageIndex: number) => {
    setSections((previous) =>
      previous.map((section) =>
        section.id === id
          ? {
              ...section,
              images: section.images.filter(
                (_, index) => index !== imageIndex
              ),
            }
          : section
      )
    );
  };

  /* -------------------------------------------------------
     IMAGE UPLOAD
  ------------------------------------------------------- */

  const handleImageUpload = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files || []);
    const targetId = imagePickerSection;

    if (targetId === null || files.length === 0) return;

    const validFiles = files.filter(
      (file) =>
        file.type.startsWith("image/") &&
        file.size <= 5 * 1024 * 1024
    );

    if (validFiles.length === 0) {
      alert("Choose an image file smaller than 5MB.");
      event.target.value = "";
      return;
    }

    if (validFiles.length !== files.length) {
      alert("Some files were skipped. Images must be smaller than 5MB.");
    }

    const readers = validFiles.map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();

          reader.onload = () => {
            if (typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("Unable to read image."));
            }
          };

          reader.onerror = () => reject(new Error("Image upload failed."));
          reader.readAsDataURL(file);
        })
    );

    Promise.all(readers)
      .then((images) => {
        addImagesToSection(targetId, images);
        setImagePickerSection(null);
      })
      .catch(() => {
        alert("One or more images could not be loaded.");
      });

    event.target.value = "";
  };

  const selectStockImage = (imageUrl: string) => {
    if (imagePickerSection === null) return;

    addImagesToSection(imagePickerSection, [imageUrl]);
    setImagePickerSection(null);
  };

  /* -------------------------------------------------------
     REMOVE, MOVE AND DUPLICATE SECTIONS
  ------------------------------------------------------- */

  const removeSection = (id: number) => {
    setSections((previous) =>
      previous.filter((section) => section.id !== id)
    );

    if (expandedSection === id) {
      setExpandedSection(null);
    }

    if (imagePickerSection === id) {
      setImagePickerSection(null);
    }
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= sections.length) return;

    setSections((previous) => {
      const updated = [...previous];

      [updated[index], updated[newIndex]] = [
        updated[newIndex],
        updated[index],
      ];

      return updated;
    });
  };

  const duplicateSection = (section: WebsiteSection) => {
    const duplicated = {
      ...section,
      id: Date.now(),
      title: `${section.title} (Copy)`,
      images: [...section.images],
    };

    setSections((previous) => {
      const updated = [...previous];

      const index = updated.findIndex(
        (item) => item.id === section.id
      );

      updated.splice(index + 1, 0, duplicated);

      return updated;
    });

    setExpandedSection(duplicated.id);
  };

  /* -------------------------------------------------------
     RESET EDITOR
  ------------------------------------------------------- */

  const resetEditor = () => {
    const confirmed = window.confirm(
      "Reset the editor to its original demo content? Your current draft will be replaced."
    );

    if (!confirmed) return;

    setWebsiteName("My Business");
    setHeadline("Welcome to My Website");

    setDescription(
      "We help our customers discover quality products and excellent services."
    );

    setBackgroundColor("#ffffff");
    setPrimaryColor("#10264A");
    setSections(initialSections);
    setExpandedSection(1);
    setPreviewMode("Desktop");
    setImagePickerSection(null);
  };

  const getSectionIcon = (type: SectionType) =>
    sectionOptions.find((option) => option.type === type)?.icon || "📄";

  /* -------------------------------------------------------
     PREVIEW PLACEHOLDER CARDS
  ------------------------------------------------------- */

  const renderPlaceholderCards = (
    labels: string[],
    style: "grid" | "list" | "cards" = "grid",
    images: string[] = []
  ) => (
    <div
      className={
        style === "list"
          ? "mt-6 space-y-3"
          : style === "cards"
            ? "mt-6 flex flex-col gap-3 sm:flex-row"
            : "mt-6 grid gap-3 sm:grid-cols-3"
      }
    >
      {labels.map((label, index) => (
        <div
          key={label}
          className={`overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-4 ${
            style === "list" ? "flex items-center gap-4 text-left" : ""
          }`}
        >
          {images[index] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={images[index]}
              alt={label}
              className="h-32 w-full rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-28 items-center justify-center rounded-lg bg-slate-200 text-3xl">
              {index === 0 ? "✦" : index === 1 ? "◆" : "●"}
            </div>
          )}

          <div className="mt-3">
            <p className="text-xs font-bold text-slate-700">{label}</p>
            <p className="mt-2 text-[10px] leading-5 text-slate-400">
              Your content will appear here.
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  /* -------------------------------------------------------
     RENDER EACH SECTION PREVIEW
  ------------------------------------------------------- */

  const renderSectionPreview = (section: WebsiteSection) => {
    const layout = section.layout;

    if (section.type === "Gallery") {
      if (section.images.length === 0) {
        return (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="flex aspect-square items-center justify-center rounded-xl bg-slate-100 text-3xl"
              >
                🖼️
              </div>
            ))}
          </div>
        );
      }

      return (
        <div
          className={`mt-6 grid gap-3 ${
            layout === "masonry"
              ? "grid-cols-2 items-start"
              : layout === "cards"
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-2 sm:grid-cols-3"
          }`}
        >
          {section.images.map((image, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${image}-${index}`}
              src={image}
              alt={`Gallery image ${index + 1}`}
              className={`w-full rounded-xl object-cover ${
                layout === "masonry" && index % 2 === 0
                  ? "h-40"
                  : layout === "cards"
                    ? "h-52"
                    : "aspect-square"
              }`}
            />
          ))}
        </div>
      );
    }

    if (section.type === "Services" || section.type === "Products") {
      return renderPlaceholderCards(
        section.type === "Services"
          ? ["Service One", "Service Two", "Service Three"]
          : ["Product One", "Product Two", "Product Three"],
        layout === "list"
          ? "list"
          : layout === "cards"
            ? "cards"
            : "grid",
        section.images
      );
    }

    if (section.type === "Testimonials") {
      const reviews = [
        "Excellent service and a wonderful experience.",
        "I am very happy with the quality provided.",
        "Professional, reliable and easy to work with.",
      ];

      if (layout === "centered") {
        return (
          <div className="mx-auto mt-6 max-w-xl rounded-2xl bg-slate-50 p-8">
            <p className="text-xl text-amber-500">★★★★★</p>

            <p className="mt-4 text-sm italic leading-7 text-slate-600">
              "{reviews[0]}"
            </p>

            <p className="mt-4 text-xs font-bold text-slate-800">
              Happy Customer
            </p>
          </div>
        );
      }

      return (
        <div
          className={`mt-6 grid gap-3 ${
            layout === "grid" ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          {reviews.map((review, index) => (
            <div key={review} className="rounded-xl bg-slate-50 p-5">
              <p className="text-amber-500">★★★★★</p>

              <p className="mt-3 text-xs leading-6 text-slate-600">
                "{review}"
              </p>

              <p className="mt-3 text-xs font-bold text-slate-800">
                Customer {index + 1}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (section.type === "Contact") {
      const contactDetails = (
        <div className="space-y-3 text-left">
          {["Phone number", "Email address", "Business location"].map(
            (item) => (
              <div
                key={item}
                className="rounded-xl bg-slate-50 p-4 text-xs font-semibold text-slate-600"
              >
                {item}
              </div>
            )
          )}
        </div>
      );

      const contactForm = (
        <div className="space-y-3 rounded-xl border border-slate-100 p-5">
          <div className="rounded-lg bg-slate-50 p-3 text-left text-xs text-slate-400">
            Your name
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-left text-xs text-slate-400">
            Your email
          </div>

          <div className="h-20 rounded-lg bg-slate-50 p-3 text-left text-xs text-slate-400">
            Your message
          </div>

          <div
            className="rounded-lg p-3 text-xs font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            Send Message
          </div>
        </div>
      );

      if (layout === "centered") {
        return (
          <div className="mx-auto mt-6 max-w-lg space-y-5">
            {contactDetails}
            {contactForm}
          </div>
        );
      }

      if (layout === "cards") {
        return renderPlaceholderCards(
          ["Phone Number", "Email Address", "Location"],
          "grid"
        );
      }

      return (
        <div className="mt-6 grid gap-5 text-left md:grid-cols-2">
          {contactDetails}
          {contactForm}
        </div>
      );
    }

    if (section.type === "About" || section.type === "Custom") {
      if (layout === "centered") {
        return (
          <div className="mx-auto mt-6 max-w-2xl">
            {section.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={section.images[0]}
                alt={section.title}
                className="mx-auto mb-5 h-48 w-full max-w-md rounded-2xl object-cover"
              />
            ) : (
              <div className="mx-auto mb-5 flex h-40 max-w-md items-center justify-center rounded-2xl bg-slate-100 text-4xl">
                🖼️
              </div>
            )}

            <p className="text-sm leading-7 text-slate-500">
              {section.description}
            </p>
          </div>
        );
      }

      return (
        <div
          className={`mt-6 grid items-center gap-6 text-left md:grid-cols-2 ${
            layout === "reverse"
              ? "md:[&>div:first-child]:order-2"
              : ""
          }`}
        >
          {section.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={section.images[0]}
              alt={section.title}
              className="h-52 w-full rounded-2xl object-cover"
            />
          ) : (
            <div className="flex min-h-48 items-center justify-center rounded-2xl bg-slate-100 text-5xl">
              🖼️
            </div>
          )}

          <div>
            <p className="text-sm leading-7 text-slate-500">
              {section.description}
            </p>

            <button
              type="button"
              className="mt-5 rounded-lg px-5 py-3 text-xs font-bold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              Learn More
            </button>
          </div>
        </div>
      );
    }

    if (section.type === "Hero") {
      return (
        <div className="mt-6">
          {section.images[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={section.images[0]}
              alt={section.title}
              className="mx-auto max-h-72 w-full rounded-2xl object-cover"
            />
          )}

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-500">
            {section.description}
          </p>
        </div>
      );
    }

    return (
      <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-500">
        {section.description}
      </p>
    );
  };

  /* -------------------------------------------------------
     MAIN EDITOR INTERFACE
  ------------------------------------------------------- */

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex min-h-[72px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="/website-studio"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10264A] font-black text-white"
            >
              KD
            </a>

            <div>
              <p className="text-sm font-black text-[#10264A]">
                Website Studio
              </p>

              <p className="text-xs text-slate-500">
                Visual Website Editor
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-lg px-3 py-2 text-xs font-bold ${
                saveStatus === "saved"
                  ? "bg-green-50 text-green-700"
                  : saveStatus === "error"
                    ? "bg-red-50 text-red-700"
                    : "bg-amber-50 text-amber-700"
              }`}
            >
              {saveStatus === "loading" && "Loading Draft..."}
              {saveStatus === "saving" && "Saving Changes..."}
              {saveStatus === "saved" && "✓ All Changes Saved"}
              {saveStatus === "error" && "Save Failed"}
            </span>

            {cloudId && (
              <span
                className={`rounded-lg px-3 py-2 text-xs font-bold ${
                  cloudSyncStatus === "saved"
                    ? "bg-green-50 text-green-700"
                    : cloudSyncStatus === "error"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {cloudSyncStatus === "idle" && "Cloud: Waiting"}
                {cloudSyncStatus === "syncing" && "Cloud: Syncing..."}
                {cloudSyncStatus === "saved" && "Cloud: Synced"}
                {cloudSyncStatus === "error" && "Cloud: Sync Failed"}
              </span>
            )}

            <button
              type="button"
              onClick={resetEditor}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Reset Demo
            </button>
            
            <button
  type="button"
  onClick={() => {
    const params = new URLSearchParams(window.location.search);

    window.location.href = `/website-studio/preview?${params.toString()}`;
  }}
  className="rounded-xl border border-blue-700 px-5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
>
  Preview Website
</button>

            <button
              type="button"
              disabled
              title="Publishing will be connected later"
              className="cursor-not-allowed rounded-xl bg-[#10264A] px-4 py-2.5 text-xs font-bold text-white opacity-60"
            >
              Publish
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-5 p-4 sm:p-6 lg:grid-cols-[390px_minmax(0,1fr)]">
        {/* LEFT SIDEBAR */}
        <aside className="space-y-5">
          {/* WEBSITE DETAILS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-[#10264A]">
              Website details
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Give your website its identity.
            </p>

            <label className="mt-5 block text-xs font-bold text-slate-600">
              Website name
            </label>

            <input
              value={websiteName}
              onChange={(event) => setWebsiteName(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
            />

            <label className="mt-5 block text-xs font-bold text-slate-600">
              Main headline
            </label>

            <textarea
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              rows={2}
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
            />

            <label className="mt-5 block text-xs font-bold text-slate-600">
              Introduction
            </label>

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
            />
          </section>

          {/* DESIGN SETTINGS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-[#10264A]">
              Design and colours
            </h2>

            <div className="mt-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-700">
                  Primary colour
                </p>

                <p className="text-xs text-slate-400">
                  Buttons and highlights
                </p>
              </div>

              <input
                type="color"
                value={primaryColor}
                onChange={(event) => setPrimaryColor(event.target.value)}
                className="h-11 w-14 cursor-pointer rounded-lg border border-slate-200 p-1"
              />
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-700">
                  Background colour
                </p>

                <p className="text-xs text-slate-400">
                  Website background
                </p>
              </div>

              <input
                type="color"
                value={backgroundColor}
                onChange={(event) => setBackgroundColor(event.target.value)}
                className="h-11 w-14 cursor-pointer rounded-lg border border-slate-200 p-1"
              />
            </div>
          </section>

          {/* SECTION MANAGER */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-black text-[#10264A]">
                  Page structure
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Add, arrange and customise sections.
                </p>
              </div>

              <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-black text-blue-700">
                {sections.length} Sections
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-dashed border-blue-200 bg-blue-50/50 p-4">
              <p className="text-xs font-black text-[#10264A]">
                Choose a section
              </p>

              <select
                value={newSectionType}
                onChange={(event) =>
                  setNewSectionType(event.target.value as SectionType)
                }
                className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"
              >
                {sectionOptions.map((option) => (
                  <option key={option.type} value={option.type}>
                    {option.icon} {option.type}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => createSection(newSectionType)}
                className="mt-3 w-full rounded-lg bg-[#10264A] px-4 py-3 text-xs font-bold text-white hover:bg-blue-900"
              >
                + Add Section
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowSectionLibrary(!showSectionLibrary)
                }
                className="mt-3 w-full text-xs font-bold text-blue-700"
              >
                {showSectionLibrary
                  ? "Hide section library"
                  : "Explore all section types"}
              </button>

              {showSectionLibrary && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {sectionOptions.map((option) => (
                    <button
                      key={option.type}
                      type="button"
                      onClick={() => createSection(option.type)}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-blue-400"
                    >
                      <span className="text-xl">{option.icon}</span>

                      <p className="mt-2 text-xs font-black text-[#10264A]">
                        {option.type}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {option.description}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              {sections.map((section, index) => {
                const isExpanded = expandedSection === section.id;

                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    <div className="flex items-center gap-2 bg-slate-50 p-3">
                      <span className="text-lg">
                        {getSectionIcon(section.type)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSection(
                            isExpanded ? null : section.id
                          )
                        }
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-black text-[#10264A]">
                          {section.title || "Untitled Section"}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          SECTION {index + 1} · {section.type}
                        </p>
                      </button>

                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(index, -1)}
                          disabled={index === 0}
                          className="rounded border bg-white px-2 py-1 text-xs disabled:opacity-30"
                          aria-label="Move section up"
                        >
                          ↑
                        </button>

                        <button
                          type="button"
                          onClick={() => moveSection(index, 1)}
                          disabled={index === sections.length - 1}
                          className="rounded border bg-white px-2 py-1 text-xs disabled:opacity-30"
                          aria-label="Move section down"
                        >
                          ↓
                        </button>

                        <button
                          type="button"
                          onClick={() => duplicateSection(section)}
                          className="rounded border bg-white px-2 py-1 text-xs"
                          aria-label="Duplicate section"
                        >
                          ⧉
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-4 border-t p-4">
                        <label className="block text-xs font-bold text-slate-600">
                          Section heading
                        </label>

                        <input
                          value={section.title}
                          onChange={(event) =>
                            updateSection(
                              section.id,
                              "title",
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                        />

                        <label className="block text-xs font-bold text-slate-600">
                          Description
                        </label>

                        <textarea
                          value={section.description}
                          onChange={(event) =>
                            updateSection(
                              section.id,
                              "description",
                              event.target.value
                            )
                          }
                          rows={3}
                          className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-xs leading-6"
                        />

                        <label className="block text-xs font-bold text-slate-600">
                          Choose section layout
                        </label>

                        <select
                          value={section.layout}
                          onChange={(event) =>
                            updateSection(
                              section.id,
                              "layout",
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-xs font-semibold"
                        >
                          {layoutOptions[section.type].map((option) => (
                            <option
                              key={option.value}
                              value={option.value}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>

                        {/* IMAGE MANAGEMENT */}
                        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-black text-[#10264A]">
                                Section images
                              </p>

                              <p className="mt-1 text-[10px] text-slate-500">
                                {section.images.length} image(s) selected
                              </p>
                            </div>

                            <span className="text-xl">🖼️</span>
                          </div>

                          {section.images.length > 0 && (
                            <div className="mt-3 grid grid-cols-3 gap-2">
                              {section.images.map((image, imageIndex) => (
                                <div
                                  key={`${image}-${imageIndex}`}
                                  className="group relative"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={image}
                                    alt={`Section image ${imageIndex + 1}`}
                                    className="h-20 w-full rounded-lg border border-slate-200 object-cover"
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeSectionImage(
                                        section.id,
                                        imageIndex
                                      )
                                    }
                                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                                    aria-label="Remove image"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setImagePickerSection(section.id);
                              setImageTab("stock");
                              setStockSearch("");
                              setStockCategory("All");
                            }}
                            className="mt-3 w-full rounded-lg bg-[#10264A] px-3 py-3 text-xs font-bold text-white hover:bg-blue-900"
                          >
                            + Add or Choose Images
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeSection(section.id)}
                          className="w-full rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100"
                        >
                          Delete This Section
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </aside>

        {/* LIVE PREVIEW */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
            <div>
              <h2 className="font-black text-[#10264A]">
                Live Preview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Preview your website as you build it.
              </p>
            </div>

            <div className="flex rounded-xl bg-slate-100 p-1">
              {["Desktop", "Mobile"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewMode(mode)}
                  className={`rounded-lg px-4 py-2 text-xs font-bold ${
                    previewMode === mode
                      ? "bg-white text-[#10264A] shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  {mode === "Desktop" ? "▣ Desktop" : "▯ Mobile"}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-[700px] overflow-auto bg-slate-100 p-3 sm:p-6">
            <div
              className={`mx-auto min-h-[650px] overflow-hidden rounded-xl shadow-lg transition-all duration-300 ${
                previewMode === "Mobile"
                  ? "max-w-[390px]"
                  : "max-w-[1100px]"
              }`}
              style={{ backgroundColor }}
            >
              {/* WEBSITE NAVIGATION */}
              <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-8">
                <h3
                  className="text-lg font-black"
                  style={{ color: primaryColor }}
                >
                  {websiteName || "Your Business"}
                </h3>

                <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-500">
                  <span>Home</span>

                  {sections
                    .filter((section) => section.type !== "Hero")
                    .slice(0, 4)
                    .map((section) => (
                      <span key={section.id}>{section.title}</span>
                    ))}
                </div>
              </nav>

              {/* MAIN HERO */}
              <section
                className="px-6 py-20 text-center sm:px-12"
                style={{ backgroundColor }}
              >
                <span
                  className="rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  Welcome
                </span>

                <h1
                  className="mx-auto mt-7 max-w-3xl text-3xl font-black leading-tight sm:text-5xl"
                  style={{ color: primaryColor }}
                >
                  {headline || "Your Website Headline"}
                </h1>

                <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-500">
                  {description}
                </p>

                <button
                  type="button"
                  className="mt-8 rounded-xl px-7 py-4 text-xs font-bold text-white shadow-md"
                  style={{ backgroundColor: primaryColor }}
                >
                  Discover More
                </button>
              </section>

              {/* DYNAMIC SECTIONS */}
              <div className="space-y-5 px-5 py-10 sm:px-10">
                {sections.map((section) => (
                  <section
                    key={section.id}
                    className="rounded-2xl border border-slate-100 bg-white p-6 text-center shadow-sm sm:p-8"
                  >
                    <span className="text-2xl">
                      {getSectionIcon(section.type)}
                    </span>

                    <p className="mt-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {section.type} · {section.layout}
                    </p>

                    <h2
                      className="mt-2 text-xl font-black sm:text-2xl"
                      style={{ color: primaryColor }}
                    >
                      {section.title || "Untitled Section"}
                    </h2>

                    {renderSectionPreview(section)}
                  </section>
                ))}
              </div>

              {/* FOOTER */}
              <footer
                className="px-6 py-8 text-center text-xs text-white"
                style={{ backgroundColor: primaryColor }}
              >
                © 2026 {websiteName || "Your Business"}. All rights
                reserved.
              </footer>
            </div>
          </div>
        </section>
      </div>

      {/* IMAGE LIBRARY MODAL */}
      {imagePickerSection !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-7">
              <div>
                <h2 className="text-lg font-black text-[#10264A]">
                  Image Library
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Choose images for your website section.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setImagePickerSection(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200"
                aria-label="Close image library"
              >
                ×
              </button>
            </div>

            {/* IMAGE TABS */}
            <div className="flex gap-2 border-b border-slate-200 px-5 pt-4 sm:px-7">
              <button
                type="button"
                onClick={() => setImageTab("stock")}
                className={`rounded-t-lg px-5 py-3 text-xs font-bold ${
                  imageTab === "stock"
                    ? "border-b-2 border-[#10264A] bg-blue-50 text-[#10264A]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                Stock Image Library
              </button>

              <button
                type="button"
                onClick={() => setImageTab("upload")}
                className={`rounded-t-lg px-5 py-3 text-xs font-bold ${
                  imageTab === "upload"
                    ? "border-b-2 border-[#10264A] bg-blue-50 text-[#10264A]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                Upload From Device
              </button>
            </div>

            {/* STOCK LIBRARY */}
            {imageTab === "stock" && (
              <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="search"
                    value={stockSearch}
                    onChange={(event) => setStockSearch(event.target.value)}
                    placeholder="Search images, e.g. fashion, food, business..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />

                  <select
                    value={stockCategory}
                    onChange={(event) =>
                      setStockCategory(event.target.value)
                    }
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    {[
                      "All",
                      "Fashion",
                      "Products",
                      "Business",
                      "Food",
                      "Interior",
                      "Nature",
                    ].map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {filteredStockImages.map((image) => (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => selectStockImage(image.url)}
                      className="group overflow-hidden rounded-xl border border-slate-200 text-left transition hover:border-blue-500 hover:shadow-md"
                    >
                      <div className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={image.title}
                          className="h-32 w-full object-cover transition duration-300 group-hover:scale-105 sm:h-40"
                        />

                        <span className="absolute inset-0 flex items-center justify-center bg-[#10264A]/0 text-sm font-bold text-white transition group-hover:bg-[#10264A]/50">
                          <span className="opacity-0 group-hover:opacity-100">
                            + Select Image
                          </span>
                        </span>
                      </div>

                      <div className="p-3">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {image.title}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          {image.category}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                {filteredStockImages.length === 0 && (
                  <div className="py-16 text-center">
                    <p className="text-3xl">🔍</p>

                    <p className="mt-3 text-sm font-bold text-slate-700">
                      No images found
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Try another search or category.
                    </p>
                  </div>
                )}

                <p className="mt-6 text-[10px] leading-5 text-slate-400">
                  Stock image previews are loaded from Unsplash. Check the
                  relevant image licence and terms before using images in
                  published commercial projects.
                </p>
              </div>
            )}

            {/* DEVICE UPLOAD */}
            {imageTab === "upload" && (
              <div className="flex-1 overflow-y-auto p-5 sm:p-10">
                <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/50 px-5 py-10 text-center transition hover:border-blue-500 hover:bg-blue-50">
                  <span className="text-5xl">☁️</span>

                  <span className="mt-5 text-base font-black text-[#10264A]">
                    Upload your images
                  </span>

                  <span className="mt-2 max-w-sm text-xs leading-6 text-slate-500">
                    Select photographs and graphics from your phone or
                    computer. You can select multiple images.
                  </span>

                  <span className="mt-5 rounded-xl bg-[#10264A] px-6 py-3 text-xs font-bold text-white">
                    Browse Device
                  </span>

                  <span className="mt-4 text-[10px] text-slate-400">
                    JPG, PNG, WEBP · Maximum 5MB per image
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>

                <div className="mt-6 rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold text-slate-700">
                    Important information
                  </p>

                  <p className="mt-2 text-xs leading-6 text-slate-500">
                    Uploaded images are saved with your draft in this
                    browser. Permanent cloud image storage will be
                    connected when we build the platform backend.
                  </p>
                </div>
              </div>
            )}

            {/* MODAL FOOTER */}
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 sm:px-7">
              <p className="text-[10px] text-slate-400">
                Select an image to add it to your section.
              </p>

              <button
                type="button"
                onClick={() => setImagePickerSection(null)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}