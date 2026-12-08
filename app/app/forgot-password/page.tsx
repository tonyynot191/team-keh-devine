"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Unable to process your request.");
        return;
      }

      setSuccess(true);
      setMessage(
        result.message ||
          "If an account exists for that email, a password reset link will be sent."
      );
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
          Forgot Password?
        </h1>

        <p className="mt-4 max-w-xs text-sm leading-7 text-blue-100">
          Enter the email address connected to your account. If it exists, we
          will send you a password reset link.
        </p>

        <div className="mt-10 w-full rounded-3xl border border-white/15 bg-white p-6 text-left shadow-2xl sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                placeholder="Enter your email"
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
              disabled={loading}
              className="w-full rounded-xl bg-blue-950 px-5 py-3.5 font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          <Link
            href="/app/login"
            className="mt-6 block text-center text-sm font-semibold text-blue-800 hover:underline"
          >
            Back to Sign In
          </Link>
        </div>

        <p className="mt-12 text-xs text-blue-200/70">
          Your student experience, all in one place.
        </p>
      </div>
    </main>
  );
}
