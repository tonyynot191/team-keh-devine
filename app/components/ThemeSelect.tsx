"use client";

import { setTheme, useTheme, type AppTheme } from "./theme";

export default function ThemeSelect() {
  const theme = useTheme();

  return (
    <label className="flex items-center gap-2">
      Appearance
      <select
        value={theme}
        onChange={(event) => setTheme(event.target.value as AppTheme)}
        className="rounded-lg border border-white/30 bg-slate-900 px-2 py-1 text-white"
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">Default</option>
      </select>
    </label>
  );
}
