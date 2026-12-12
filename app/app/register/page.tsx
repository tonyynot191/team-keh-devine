"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

function safeNextPath(value: string | null) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/app";
  }

  try {
    const destination = new URL(
      value,
      "https://team-keh-devine.invalid"
    );

    if (
      destination.origin !== "https://team-keh-devine.invalid" ||
      (
        destination.pathname !== "/app" &&
        !destination.pathname.startsWith("/app/")
      )
    ) {
      return "/app";
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/app";
  }
}

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    username: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [nextPath, setNextPath] = useState("/app");
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [registrationSettings, setRegistrationSettings] = useState({
    registrationEnabled: true,
    studentRegistrationEnabled: true,
    usernameRequired: false,
  });

  const registrationAvailable =
    registrationSettings.registrationEnabled &&
    registrationSettings.studentRegistrationEnabled;

  useEffect(() => {
    setNextPath(
      safeNextPath(new URLSearchParams(window.location.search).get("next"))
    );

    async function loadRegistrationSettings() {
      try {
        const response = await fetch(
          "/api/auth/registration-settings",
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Unable to load registration settings.");
        }

        setRegistrationSettings(result.settings);
      } catch {
        setMessage(
          "Unable to check registration availability. Please refresh the page."
        );
      } finally {
        setSettingsLoading(false);
      }
    }

    loadRegistrationSettings();
  }, []);

  function updateField(
    field: keyof typeof form,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (settingsLoading) {
      setMessage("Please wait while registration settings load.");
      return;
    }

    if (!registrationAvailable) {
      setMessage("Student registration is currently unavailable.");
      return;
    }

    if (
      registrationSettings.usernameRequired &&
      !form.username.trim()
    ) {
      setMessage("Please enter a username.");
      return;
    }

    if (form.password.length < 12) {
      setMessage("Password must be at least 12 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Team-Keh-Client": "app",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Registration failed.");
        return;
      }

      setStep(2);
      setMessage("");
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleImageUpload() {
    if (!selectedImage) {
      setMessage("Choose a profile picture first, or skip this step.");
      return;
    }

    setMessage("");
    setUploadingImage(true);

    try {
      const imageData = new FormData();
      imageData.append("image", selectedImage);

      const response = await fetch("/api/profile/image", {
        method: "POST",
        headers: {
          "X-Team-Keh-Client": "app",
        },
        body: imageData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage(result.message || "Profile picture upload failed.");
        return;
      }

      router.push(nextPath);
    } catch {
      setMessage("Unable to upload your picture. You can skip this step.");
    } finally {
      setUploadingImage(false);
    }
  }

  const loginHref =
    nextPath === "/app"
      ? "/app/login"
      : `/app/login?next=${encodeURIComponent(nextPath)}`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {step === 1 ? (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-blue-900">
                Create Account
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Join Team Keh & Devine today.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {settingsLoading && (
                <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                  Checking registration availability...
                </p>
              )}

              {!settingsLoading && !registrationAvailable && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  Student registration is currently unavailable. Please contact
                  the platform administrator.
                </p>
              )}

              <fieldset
                disabled={settingsLoading || !registrationAvailable || loading}
                className="space-y-5"
              >
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Full Name
                  </label>

                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Email Address
                  </label>

                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                    placeholder="Enter your email"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    {registrationSettings.usernameRequired
                      ? "Username (Required)"
                      : "Username (Optional)"}
                  </label>

                  <input
                    type="text"
                    required={registrationSettings.usernameRequired}
                    autoComplete="username"
                    value={form.username}
                    onChange={(event) =>
                      updateField("username", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                    placeholder="Choose a username"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Password
                  </label>

                  <input
                    type="password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
                    placeholder="At least 12 characters"
                  />
                </div>

                {message && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || settingsLoading || !registrationAvailable}
                  className="w-full rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Creating Account..." : "Next"}
                </button>
              </fieldset>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link
                href={loginHref}
                className="font-semibold text-blue-800 hover:underline"
              >
                Log in
              </Link>
            </p>
          </>
        ) : (
          <div className="space-y-6 text-center">
            <div>
              <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-blue-900">
                <span className="text-4xl">+</span>
              </div>

              <h1 className="text-2xl font-bold text-blue-900">
                Add a Profile Picture
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Your account has been created. You can add a picture now or
                skip this step and add one later in Profile Settings.
              </p>
            </div>

            <div className="text-left">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Choose a picture
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(event) =>
                  setSelectedImage(event.target.files?.[0] ?? null)
                }
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />

              <p className="mt-2 text-xs text-slate-500">
                JPEG, PNG, WEBP or AVIF. Maximum size: 5 MB.
              </p>

              {selectedImage && (
                <p className="mt-2 break-all text-sm text-slate-600">
                  Selected: {selectedImage.name}
                </p>
              )}
            </div>

            {message && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {message}
              </p>
            )}

            <button
              type="button"
              onClick={handleImageUpload}
              disabled={!selectedImage || uploadingImage}
              className="w-full rounded-xl bg-blue-900 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploadingImage ? "Uploading Picture..." : "Upload Picture"}
            </button>

            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => router.push(nextPath)}
              className="w-full rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Skip for Now
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
