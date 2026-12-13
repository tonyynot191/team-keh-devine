"use client";

import { useCallback, useEffect, useState } from "react";

type SecuritySettings = {
  minimumPasswordLength: number;
  maxFailedLoginAttempts: number;
  loginAttemptWindowMinutes: number;
  loginBlockDurationMinutes: number;
  sessionDurationDays: number;
};

const defaultSettings: SecuritySettings = {
  minimumPasswordLength: 12,
  maxFailedLoginAttempts: 5,
  loginAttemptWindowMinutes: 15,
  loginBlockDurationMinutes: 15,
  sessionDurationDays: 365,
};

const fields: {
  key: keyof SecuritySettings;
  title: string;
  description: string;
  min: number;
  max: number;
  unit: string;
}[] = [
  {
    key: "minimumPasswordLength",
    title: "Minimum Password Length",
    description: "Minimum number of characters required for new passwords.",
    min: 12,
    max: 64,
    unit: "characters",
  },
  {
    key: "maxFailedLoginAttempts",
    title: "Maximum Failed Login Attempts",
    description: "Number of unsuccessful attempts allowed before a temporary block.",
    min: 3,
    max: 10,
    unit: "attempts",
  },
  {
    key: "loginAttemptWindowMinutes",
    title: "Failed Login Tracking Window",
    description: "Period used to count unsuccessful login attempts.",
    min: 5,
    max: 60,
    unit: "minutes",
  },
  {
    key: "loginBlockDurationMinutes",
    title: "Temporary Login Block Duration",
    description: "How long an account remains blocked after exceeding the attempt limit.",
    min: 5,
    max: 1440,
    unit: "minutes",
  },
  {
    key: "sessionDurationDays",
    title: "Session Duration",
    description: "Number of days a successful login remains valid without activity.",
    min: 1,
    max: 365,
    unit: "days",
  },
];

export default function SecuritySettingsPanel() {
  const [settings, setSettings] =
    useState<SecuritySettings>(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/settings", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load security settings."
        );
      }

      const saved = data.settings.find(
        (item: { category: string; value: unknown }) =>
          item.category === "SECURITY"
      );

      if (
        saved?.value &&
        typeof saved.value === "object" &&
        !Array.isArray(saved.value)
      ) {
        setSettings({
          ...defaultSettings,
          ...saved.value,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load security settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function updateSetting(
    key: keyof SecuritySettings,
    value: number
  ) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setNotice("");
    setError("");
  }

  async function saveSettings() {
    setError("");
    setNotice("");

    for (const field of fields) {
      const value = settings[field.key];

      if (
        !Number.isInteger(value) ||
        value < field.min ||
        value > field.max
      ) {
        setError(
          `${field.title} must be between ${field.min} and ${field.max}.`
        );
        return;
      }
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: "SECURITY",
          value: settings,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save security settings."
        );
      }

      setNotice("Security settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save security settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Loading security settings...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <h3 className="font-semibold text-blue-900">
          Authentication Security
        </h3>

        <p className="mt-1 text-xs leading-5 text-blue-800">
          These settings define the platform security policy.
          Changes will only affect authentication after the
          corresponding backend enforcement is implemented.
          Existing accounts and passwords will not be modified.
        </p>
      </section>

      <section className="space-y-4">
        {fields.map((field) => (
          <div
            key={field.key}
            className="rounded-xl border border-slate-200 p-4"
          >
            <label
              htmlFor={field.key}
              className="block text-sm font-semibold text-slate-800"
            >
              {field.title}
            </label>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              {field.description}
            </p>

            <div className="mt-3 flex items-center gap-3">
              <input
                id={field.key}
                type="number"
                min={field.min}
                max={field.max}
                step={1}
                value={settings[field.key]}
                onChange={(event) =>
                  updateSetting(
                    field.key,
                    Number(event.target.value)
                  )
                }
                className="w-full max-w-[180px] rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />

              <span className="text-sm text-slate-500">
                {field.unit}
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Allowed range: {field.min}–{field.max}
            </p>
          </div>
        ))}
      </section>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Security Settings"}
        </button>
      </div>
    </div>
  );
}
