"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

function safeNextPath(value: string | null) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/app/profile";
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
      return "/app/profile";
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/app/profile";
  }
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [nextPath, setNextPath] = useState("/app/profile");
  const [showLoginForm, setShowLoginForm] = useState(false);

  useEffect(() => {
    setNextPath(
      safeNextPath(new URLSearchParams(window.location.search).get("next"))
    );
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Login failed.");
        return;
      }

      router.push(nextPath);
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const registerHref =
    nextPath === "/app/profile"
      ? "/app/register"
      : `/app/register?next=${encodeURIComponent(nextPath)}`;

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
          Welcome to
        </p>

        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
          Team Keh <span className="text-blue-300">&</span> Devine
        </h1>

        <p className="mt-4 max-w-xs text-sm leading-7 text-blue-100">
          Everything Students Need, In One Place.
        </p>

        {!showLoginForm ? (
          <div className="mt-12 w-full space-y-5">
            <button
              type="button"
              onClick={() => setShowLoginForm(true)}
              className="w-full rounded-2xl bg-white px-6 py-4 text-base font-bold text-blue-950 shadow-xl transition hover:bg-blue-50 active:scale-[0.98]"
            >
              Sign In
            </button>

            <p className="text-sm text-blue-100">
              Don&apos;t have an account?{" "}
              <Link
                href={registerHref}
                className="font-bold text-white underline decoration-blue-300 underline-offset-4"
              >
                Sign Up
              </Link>
            </p>
          </div>
        ) : (
          <div className="mt-10 w-full rounded-3xl border border-white/15 bg-white p-6 text-left shadow-2xl sm:p-8">
            <div className="mb-7 text-center">
              <h2 className="text-2xl font-bold text-blue-950">
                Welcome Back
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Sign in to continue to your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  placeholder="Enter your email"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  placeholder="Enter your password"
                />
              </div>

              <div className="text-right">
                <Link
                  href="/app/forgot-password"
                  className="text-sm font-semibold text-blue-800 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              {message && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-950 px-5 py-3.5 font-bold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href={registerHref}
                className="font-bold text-blue-800 hover:underline"
              >
                Sign Up
              </Link>
            </p>

            <button
              type="button"
              onClick={() => {
                setShowLoginForm(false);
                setMessage("");
              }}
              className="mt-4 w-full text-center text-sm font-semibold text-slate-500 hover:text-blue-800"
            >
              Back to Welcome
            </button>
          </div>
        )}

        <p className="mt-12 text-xs text-blue-200/70">
          Your student experience, all in one place.
        </p>
      </div>
    </main>
  );
}

