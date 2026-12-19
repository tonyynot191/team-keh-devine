"use client";

import ProfilePhoto from "../ProfilePhoto";
import { useEffect, useState, type FormEvent } from "react";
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
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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
        // The profile stays empty if it cannot load.
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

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

          <div className="mt-5 flex items-center gap-4 rounded-2xl bg-[#10264A] p-4 text-white">
          <ProfilePhoto
            key={user?.profileImageUrl ?? "none"}
            name={user?.name || user?.username || "Student"}
            imageUrl={user?.profileImageUrl ?? null}
            className="h-20 w-20 text-2xl"
          />
          <div className="min-w-0">
            <p className="font-semibold">
              {loadingProfile ? "Loading profile..." : user?.name || user?.username || "Your profile"}
            </p>
            <p className="break-all text-sm text-blue-100">{user?.email || ""}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Tap your picture to change it. JPG, PNG, WEBP or AVIF.
        </p>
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
