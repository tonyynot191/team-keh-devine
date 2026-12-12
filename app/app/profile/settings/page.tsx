"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { AppAppearanceSettings } from "../../AppThemeProvider";

type ProfileUser = {
  name?: string | null;
  email?: string | null;
  username?: string | null;
  profileImageUrl?: string | null;
};

export default function ProfileSettingsPage() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageMessage, setImageMessage] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
          headers: {
            "X-Team-Keh-Client": "app",
          },
        });
        const result = await response.json();

        if (active && response.ok && result.user) {
          setUser(result.user);
        }
      } catch {
        if (active) setImageMessage("Could not load your profile information.");
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setImageMessage("Choose a JPG, PNG, WEBP, or AVIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageMessage("Your profile picture must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setImageLoading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/profile/image", {
        method: "POST",
        headers: {
          "X-Team-Keh-Client": "app",
        },
        body: formData,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Profile picture upload failed.");
      }

      setUser((previous) =>
        previous
          ? { ...previous, profileImageUrl: result.profileImageUrl }
          : previous
      );
      setImageMessage("Profile picture updated successfully.");
    } catch (error) {
      setImageMessage(
        error instanceof Error ? error.message : "Profile picture upload failed."
      );
    } finally {
      setImageLoading(false);
      event.target.value = "";
    }
  }

  async function handleRemoveImage() {
    setImageLoading(true);
    setImageMessage("");

    try {
      const response = await fetch("/api/profile/image", {
        method: "DELETE",
        headers: {
          "X-Team-Keh-Client": "app",
        },
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not remove your profile picture.");
      }

      setUser((previous) =>
        previous ? { ...previous, profileImageUrl: null } : previous
      );
      setImageMessage("Profile picture removed.");
    } catch (error) {
      setImageMessage(
        error instanceof Error ? error.message : "Could not remove your profile picture."
      );
    } finally {
      setImageLoading(false);
    }
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordMessage("The new passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordMessage("Your new password must be different from your current password.");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Team-Keh-Client": "app" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Password change failed.");
      }

      setPasswordSuccess(true);
      setPasswordMessage(result.message || "Your password has been changed.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordMessage(
        error instanceof Error ? error.message : "Password change failed."
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  const initials = (user?.name || user?.username || "S")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 pb-28 text-slate-900">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/app/profile"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-800 hover:underline"
        >
          <span aria-hidden="true">←</span>
          Back to Profile
        </Link>

        <header className="mt-5">
          <h1 className="text-2xl font-bold">Profile Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your profile, appearance, and account security.
          </p>
        </header>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Profile picture</h2>
          <p className="mt-1 text-sm text-slate-600">
            This picture appears on your profile and in the app navigation.
          </p>

          <div className="mt-5 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-2xl font-bold text-blue-800">
              {user?.profileImageUrl ? (
                <img
                  src={user.profileImageUrl}
                  alt="Your profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <div className="min-w-0">
              <p className="font-semibold">
                {loadingProfile ? "Loading profile..." : user?.name || user?.username || "Your profile"}
              </p>
              <p className="break-all text-sm text-slate-500">
                {user?.email || ""}
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleImageChange}
            className="hidden"
          />

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={imageLoading || loadingProfile}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {imageLoading ? "Please wait..." : "Upload picture"}
            </button>

            {user?.profileImageUrl && (
              <button
                type="button"
                disabled={imageLoading}
                onClick={handleRemoveImage}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                Remove picture
              </button>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            JPG, PNG, WEBP, or AVIF. Maximum file size: 5 MB.
          </p>

          {imageMessage && (
            <p role="status" className="mt-3 text-sm text-slate-700">
              {imageMessage}
            </p>
          )}
        </section>

        <AppAppearanceSettings />

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Change password</h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter your current password and choose a new one.
          </p>

          <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
            <div>
              <label htmlFor="currentPassword" className="mb-1.5 block text-sm font-semibold">
                Current password
              </label>
              <input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="newPassword" className="mb-1.5 block text-sm font-semibold">
                New password
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-500">
                Use at least 12 characters.
              </p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold">
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {passwordMessage && (
              <p
                role="status"
                className={`text-sm ${passwordSuccess ? "text-green-700" : "text-red-700"}`}
              >
                {passwordMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={passwordLoading}
              className="w-full rounded-xl bg-blue-800 px-4 py-3 font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordLoading ? "Changing password..." : "Update password"}
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Log out</h2>
          <p className="mt-1 text-sm text-slate-600">
            Log out of Team Keh &amp; Devine on this device.
          </p>
          <form
            action="/api/auth/logout?next=%2Fapp%2Flogin"
            method="POST"
            className="mt-4"
          >
            <button
              type="submit"
              className="w-full rounded-xl bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700"
            >
              Logout
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
