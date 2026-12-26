"use client";

import type { ReactNode } from "react";
import { setTheme, useTheme, type AppTheme } from "../components/theme";

export default function AppThemeProvider({ children }: { children: ReactNode }) {
  return <div className="app-theme-root min-h-screen">{children}</div>;
}

export function AppAppearanceSettings() {
  const theme = useTheme();

  const options: { value: AppTheme; label: string; description: string }[] = [
    {
      value: "light",
      label: "Light",
      description: "Always use the light appearance.",
    },
    {
      value: "dark",
      label: "Dark",
      description: "Always use the dark appearance.",
    },
    {
      value: "system",
      label: "Default",
      description: "Follow your device appearance setting.",
    },
  ];

  return (
    <section className="mx-auto mt-6 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-slate-950">
        App appearance
      </h2>

      <p className="mt-1 text-sm text-slate-600">
        Choose how Team Keh & Devine looks on this device.
      </p>

      <div className="mt-4 space-y-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={theme === option.value}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
              theme === option.value
                ? "border-blue-700 bg-blue-50"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                theme === option.value
                  ? "border-blue-700"
                  : "border-slate-400"
              }`}
            >
              {theme === option.value && (
                <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">
                {option.label}
              </span>
              <span className="mt-0.5 block text-xs text-slate-600">
                {option.description}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
