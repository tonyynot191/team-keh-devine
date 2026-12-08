"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AppTheme = "light" | "dark" | "system";

type AppThemeContextType = {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
};

const AppThemeContext = createContext<AppThemeContextType | null>(null);

export function useAppTheme() {
  const context = useContext(AppThemeContext);

  if (!context) {
    throw new Error("useAppTheme must be used inside AppThemeProvider.");
  }

  return context;
}

export default function AppThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<AppTheme>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    let savedTheme: string | null = null;

    try {
      savedTheme = localStorage.getItem("team-keh-app-theme");
    } catch {
      // Keep the default system appearance if storage is unavailable.
    }

    if (
      savedTheme === "light" ||
      savedTheme === "dark" ||
      savedTheme === "system"
    ) {
      setTheme(savedTheme);
    }

    setThemeReady(true);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const resolved =
        theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : theme;

      setResolvedTheme(resolved);
    };

    applyTheme();

    if (theme === "system") {
      media.addEventListener("change", applyTheme);
      return () => media.removeEventListener("change", applyTheme);
    }
  }, [theme]);

  useEffect(() => {
    if (!themeReady) return;

    try {
      localStorage.setItem("team-keh-app-theme", theme);
    } catch {
      // The selected theme still works for this session.
    }
  }, [theme, themeReady]);

  useEffect(() => {
    const root = document.documentElement;

    root.dataset.appTheme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;

    return () => {
      delete root.dataset.appTheme;
      root.style.colorScheme = "";
    };
  }, [resolvedTheme]);

  return (
    <AppThemeContext.Provider value={{ theme, setTheme }}>
      <div
        className="app-theme-root min-h-screen"
        data-app-theme={resolvedTheme}
      >
        {children}
      </div>
    </AppThemeContext.Provider>
  );
}

export function AppAppearanceSettings() {
  const { theme, setTheme } = useAppTheme();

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
