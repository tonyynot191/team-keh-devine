"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!token) {
      setMessage("This password reset link is invalid or incomplete.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Unable to reset your password.");
        return;
      }

      setSuccess(true);
      setMessage(result.message || "Your password has been reset.");
      setPassword("");
      setConfirmPassword("");
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-linear-to-br from-slate-950 via-blue-950 to-blue-900 px-5 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-8 flex h-32 w-32 items-center justify-center overflow-hidden rounded-[2rem] border border-white/20 bg-white p-3 shadow-2xl">
          <Image
            src="/team-keh-devine-logo.png"
            alt="Team Keh & Devine logo"
            width={128}
            height={128}
            priority
            className="h-full w-full object-contain"
          />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.3em] text-blue-200">
          Account Recovery
        </p>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
          Reset Password
        </h1>

        <p className="mt-4 max-w-xs text-sm leading-7 text-blue-100">
          Choose a new password for your account.
        </p>

        <div className="mt-10 w-full rounded-3xl border border-white/15 bg-white p-6 text-left shadow-2xl sm:p-8">
          {!token ? (
            <div className="space-y-5">
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                This password reset link is invalid or incomplete.
              </p>
              <Link
                href="/app/forgot-password"
                className="block text-center text-sm font-semibold text-blue-800 hover:underline"
              >
                Request a New Reset Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  placeholder="Enter your new password"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={72}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  placeholder="Confirm your new password"
                />
              </div>

              {message && (
                <p
                  role="status"
                  className={`rounded-xl p-3 text-sm ${
                    success
                      ? "bg-green-50 text-green-800"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || success}
                className="w-full rounded-xl bg-blue-950 px-5 py-3.5 font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          )}

          {success && (
            <Link
              href="/app/login"
              className="mt-5 block text-center text-sm font-bold text-blue-800 hover:underline"
            >
              Continue to Sign In
            </Link>
          )}

          {!success && (
            <Link
              href="/app/login"
              className="mt-6 block text-center text-sm font-semibold text-blue-800 hover:underline"
            >
              Back to Sign In
            </Link>
          )}
        </div>

        <p className="mt-12 text-xs text-blue-200/70">
          Your student experience, all in one place.
        </p>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100svh] items-center justify-center bg-blue-950 text-white">
          Loading password reset...
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
