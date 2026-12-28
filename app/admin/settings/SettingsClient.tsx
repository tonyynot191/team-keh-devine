"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AcademicSettingsPanel from "./AcademicSettingsPanel";
import EventsTicketingSettingsPanel from "./EventsTicketingSettingsPanel";
import NotificationSettingsPanel from "./NotificationSettingsPanel";
import SecuritySettingsPanel from "./SecuritySettingsPanel";

type SettingsCategory =
  | "GENERAL"
  | "BRANDING"
  | "USER_MANAGEMENT"
  | "ACADEMIC"
  | "EVENTS_TICKETING"
  | "NOTIFICATIONS"
  | "SECURITY";

type GeneralSettings = {
  platformName: string;
  description: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  websiteStudioEnabled: boolean;
};

type BrandingSettings = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  logoUrl: string;
  faviconUrl: string;
};
type UserManagementSettings = {
  registrationEnabled: boolean;
  usernameRequired: boolean;
  studentRegistrationEnabled: boolean;
};

const modules: {
  category: SettingsCategory;
  title: string;
  description: string;
}[] = [
  {
    category: "GENERAL",
    title: "General Settings",
    description: "Platform name, logo, description and contact information.",
  },
  {
    category: "BRANDING",
    title: "Branding & Appearance",
    description: "Platform colours, logos and visual identity.",
  },
  {
    category: "USER_MANAGEMENT",
    title: "User Management",
    description: "Registration controls and account policies.",
  },
  {
    category: "ACADEMIC",
    title: "Academic Settings",
    description: "Departments, courses, levels and academic configurations.",
  },
  {
    category: "EVENTS_TICKETING",
    title: "Events & Ticketing",
    description: "Event and ticket configurations.",
  },
  {
    category: "NOTIFICATIONS",
    title: "Notification Settings",
    description: "Email and platform notification preferences.",
  },
  {
    category: "SECURITY",
    title: "Security Settings",
    description: "Password policies, access controls and security configurations.",
  },
];

const defaultGeneral: GeneralSettings = {
  platformName: "Team Keh & Devine",
  description: "",
  logoUrl: "",
  contactEmail: "",
  contactPhone: "",
  websiteStudioEnabled: true,
};

const defaultBranding: BrandingSettings = {
  primaryColor: "#172554",
  secondaryColor: "#1D4ED8",
  accentColor: "#3B82F6",
  backgroundColor: "#F1F5F9",
  logoUrl: "",
  faviconUrl: "",
};

const defaultUserManagement: UserManagementSettings = {
  registrationEnabled: true,
  usernameRequired: false,
  studentRegistrationEnabled: true,
};

export default function SettingsClient() {
  const [activeCategory, setActiveCategory] =
    useState<SettingsCategory>("GENERAL");

  const [general, setGeneral] =
    useState<GeneralSettings>(defaultGeneral);
    const [branding, setBranding] =
  useState<BrandingSettings>(defaultBranding);
  const [userManagement, setUserManagement] =
  useState<UserManagementSettings>(defaultUserManagement);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/settings", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load settings.");
      }

      const savedGeneral = data.settings.find(
        (item: { category: string; value: GeneralSettings }) =>
          item.category === "GENERAL"
      );

      if (savedGeneral) {
        setGeneral({
          ...defaultGeneral,
          ...savedGeneral.value,
        });
      }
      const savedBranding = data.settings.find(
  (item: { category: string; value: BrandingSettings }) =>
    item.category === "BRANDING"
);

if (savedBranding) {
  setBranding({
    ...defaultBranding,
    ...savedBranding.value,
  });
}
const savedUserManagement = data.settings.find(
  (item: { category: string; value: UserManagementSettings }) =>
    item.category === "USER_MANAGEMENT"
);

if (savedUserManagement) {
  setUserManagement({
    ...defaultUserManagement,
    ...savedUserManagement.value,
  });
}
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function saveGeneral() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: "GENERAL",
          value: general,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save settings.");
      }

      setNotice("General settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveBranding() {
  setError("");
  setNotice("");

  const colourValues = [
    branding.primaryColor,
    branding.secondaryColor,
    branding.accentColor,
    branding.backgroundColor,
  ];

  if (
    colourValues.some(
      (colour) => !/^#[0-9A-Fa-f]{6}$/.test(colour)
    )
  ) {
    setError(
      "Enter a valid 6-digit hexadecimal colour for every colour field."
    );
    return;
  }

  setSaving(true);

  try {
    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category: "BRANDING",
        value: branding,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save branding settings.");
    }

    setNotice("Branding settings saved successfully.");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to save branding settings."
    );
  } finally {
    setSaving(false);
  }
}
async function saveUserManagement() {
  setSaving(true);
  setError("");
  setNotice("");

  try {
    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category: "USER_MANAGEMENT",
        value: userManagement,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to save User Management settings."
      );
    }

    setNotice("User Management settings saved successfully.");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to save User Management settings."
    );
  } finally {
    setSaving(false);
  }
}

  const activeModule = modules.find(
    (module) => module.category === activeCategory
  );

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Settings modules</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">7</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active section</p>
          <p className="mt-2 text-lg font-bold text-blue-700">
            {activeModule?.title || "Settings"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <p className="text-sm text-slate-500">Platform</p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            Team Keh & Devine
          </p>
        </div>
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 px-2 text-sm font-bold text-slate-900">
            SETTINGS MODULES
          </h2>

          <nav className="space-y-1">
            {modules.map((module) => {
              const active = activeCategory === module.category;

              return (
                <button
                  key={module.category}
                  type="button"
                  onClick={() => {
                    setActiveCategory(module.category);
                    setError("");
                    setNotice("");
                  }}
                  className={`w-full rounded-xl px-3 py-3 text-left transition ${
                    active
                      ? "bg-blue-50 text-blue-800 ring-1 ring-blue-100"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {module.title}
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    {module.description}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 border-b border-slate-100 pb-5">
            <h2 className="text-xl font-bold text-slate-900">
              {activeModule?.title}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {activeModule?.description}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {notice}
            </div>
          )}

          {activeCategory === "GENERAL" ? (
            loading ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading general settings...
              </p>
            ) : (
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Platform Name
                  </label>

                  <input
                    value={general.platformName}
                    onChange={(event) =>
                      setGeneral((current) => ({
                        ...current,
                        platformName: event.target.value,
                      }))
                    }
                    maxLength={100}
                    placeholder="Enter platform name"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Platform Description
                  </label>

                  <textarea
                    value={general.description}
                    onChange={(event) =>
                      setGeneral((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    maxLength={1000}
                    rows={4}
                    placeholder="Describe the platform..."
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Platform Logo URL
                  </label>

                  <input
                    type="url"
                    value={general.logoUrl}
                    onChange={(event) =>
                      setGeneral((current) => ({
                        ...current,
                        logoUrl: event.target.value,
                      }))
                    }
                    maxLength={2000}
                    placeholder="https://example.com/logo.png"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />

                  <p className="mt-1 text-xs text-slate-400">
                    Logo upload integration will be handled separately.
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Contact Email
                    </label>

                    <input
                      type="email"
                      value={general.contactEmail}
                      onChange={(event) =>
                        setGeneral((current) => ({
                          ...current,
                          contactEmail: event.target.value,
                        }))
                      }
                      maxLength={254}
                      placeholder="support@example.com"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Contact Phone
                    </label>

                    <input
                      type="tel"
                      value={general.contactPhone}
                      onChange={(event) =>
                        setGeneral((current) => ({
                          ...current,
                          contactPhone: event.target.value,
                        }))
                      }
                      maxLength={30}
                      placeholder="Enter contact number"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="font-semibold text-slate-900">Website Studio Availability</h3>
                      <p className="max-w-2xl text-sm text-slate-500">
                        Control whether users can access Website Studio to create or edit projects. Disabling Studio does not delete saved projects or affect published websites.
                      </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={general.websiteStudioEnabled}
                        onChange={(event) =>
                          setGeneral((current) => ({
                            ...current,
                            websiteStudioEnabled: event.target.checked,
                          }))
                        }
                        className="h-5 w-5 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-slate-700">
                        {general.websiteStudioEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={saveGeneral}
                    disabled={saving || loading}
                    className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save General Settings"}
                  </button>
                </div>
              </div>
            )
          ) : activeCategory === "BRANDING" ? (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Platform Colours
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Configure the main colours used throughout the platform.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {(
                  [
                    ["primaryColor", "Primary Colour"],
                    ["secondaryColor", "Secondary Colour"],
                    ["accentColor", "Accent Colour"],
                    ["backgroundColor", "Background Colour"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {label}
                    </label>

                    <div className="flex gap-3">
                      <input
                        type="color"
                        value={branding[key]}
                        onChange={(event) =>
                          setBranding((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))
                        }
                        className="h-12 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                      />

                      <input
                        value={branding[key]}
                        onChange={(event) =>
                          setBranding((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))
                        }
                        maxLength={7}
                        placeholder="#172554"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm uppercase outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="font-semibold text-slate-900">
                  Platform Logo & Icons
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Add the URLs for your platform logo and browser favicon.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Logo URL
                </label>

                <input
                  type="url"
                  value={branding.logoUrl}
                  onChange={(event) =>
                    setBranding((current) => ({
                      ...current,
                      logoUrl: event.target.value,
                    }))
                  }
                  maxLength={2000}
                  placeholder="https://example.com/logo.png"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Favicon URL
                </label>

                <input
                  type="url"
                  value={branding.faviconUrl}
                  onChange={(event) =>
                    setBranding((current) => ({
                      ...current,
                      faviconUrl: event.target.value,
                    }))
                  }
                  maxLength={2000}
                  placeholder="https://example.com/favicon.ico"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 font-semibold text-slate-900">
                  Live Appearance Preview
                </h3>

                <div
                  className="overflow-hidden rounded-2xl border border-slate-200 p-5"
                  style={{
                    backgroundColor: branding.backgroundColor,
                  }}
                >
                  <div
                    className="rounded-xl p-4 text-white"
                    style={{
                      backgroundColor: branding.primaryColor,
                    }}
                  >
                    <p className="text-sm font-bold">
                      Team Keh & Devine
                    </p>
                    <p className="mt-1 text-xs opacity-80">
                      Platform navigation preview
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                      style={{
                        backgroundColor: branding.secondaryColor,
                      }}
                    >
                      Primary Action
                    </button>

                    <span
                      className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                      style={{
                        backgroundColor: branding.accentColor,
                      }}
                    >
                      Accent Preview
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={saveBranding}
                  disabled={saving || loading}
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Branding Settings"}
                </button>
              </div>
                        </div>
          ) : activeCategory === "USER_MANAGEMENT" ? (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Registration Controls
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Manage how students create accounts on the platform.
                </p>
              </div>

              <div className="space-y-4">
                <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">
                      Enable Registration
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Allow new users to access the registration process.
                    </span>
                  </span>

                  <input
                    type="checkbox"
                    checked={userManagement.registrationEnabled}
                    onChange={(event) =>
                      setUserManagement((current) => ({
                        ...current,
                        registrationEnabled: event.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 accent-blue-700"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">
                      Require Username
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Require students to provide a unique username when registering.
                    </span>
                  </span>

                  <input
                    type="checkbox"
                    checked={userManagement.usernameRequired}
                    onChange={(event) =>
                      setUserManagement((current) => ({
                        ...current,
                        usernameRequired: event.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 accent-blue-700"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">
                      Allow Student Self-Registration
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Allow students to create their own accounts.
                    </span>
                  </span>

                  <input
                    type="checkbox"
                    checked={userManagement.studentRegistrationEnabled}
                    onChange={(event) =>
                      setUserManagement((current) => ({
                        ...current,
                        studentRegistrationEnabled: event.target.checked,
                      }))
                    }
                    className="mt-1 h-5 w-5 accent-blue-700"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm font-semibold text-blue-900">
                  Account Role Protection
                </p>
                <p className="mt-1 text-xs leading-5 text-blue-800">
                  Public registrations will always create STUDENT accounts.
                  Administrator and website-owner roles must be assigned
                  through trusted administrative processes.
                </p>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={saveUserManagement}
                  disabled={saving || loading}
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save User Management Settings"}
                </button>
              </div>
            </div>
                              ) : activeCategory === "ACADEMIC" ? (
            <div className="space-y-5">
              <AcademicSettingsPanel />
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="font-semibold text-slate-900">Past Questions Management</h3>
                  <p className="mt-1 text-sm text-slate-600">Add, organise, publish, archive and maintain past-question resources.</p>
                </div>
                <Link href="/admin/academics/past-questions" className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                  Manage Past Questions
                </Link>
              </section>
            </div>
          ) : activeCategory === "EVENTS_TICKETING" ? (
  <EventsTicketingSettingsPanel />
) : activeCategory === "NOTIFICATIONS" ? (
  <NotificationSettingsPanel />
) : activeCategory === "SECURITY" ? (
  <SecuritySettingsPanel />
) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <h3 className="font-semibold text-slate-800">
                {activeModule?.title}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                This module is listed in the settings dashboard but has not
                been implemented yet. We will configure it in its own stage.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}