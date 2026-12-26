"use client";

import { useSyncExternalStore } from "react";

export type AppTheme = "light" | "dark" | "system";

// Same key as before, so saved choices carry over.
const KEY = "team-keh-app-theme";
let current: AppTheme | null = null;
const listeners = new Set<() => void>();

function readTheme(): AppTheme {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "system";
}

export function applyTheme() {
  const theme = readTheme();
  const dark =
    theme === "dark" ||
    (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;

  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = root.dataset.theme;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", dark ? "#0f172a" : "#10264A"));
}

export function setTheme(theme: AppTheme) {
  current = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  applyTheme();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// Keeps open pages in step with the device and with other tabs.
export function watchTheme() {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    current = null;
    applyTheme();
    listeners.forEach((listener) => listener());
  };
  media.addEventListener("change", applyTheme);
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", applyTheme);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, (): AppTheme => "system");
}
