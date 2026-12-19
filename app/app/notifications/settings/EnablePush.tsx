"use client";

import { useState } from "react";
import { enablePush } from "@/lib/push/enable-push";

export default function EnablePush({ onEnabled }: { onEnabled: () => void }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function enable() {
    setBusy(true);
    setStatus("");
    try {
      setStatus(await enablePush(true));
      onEnabled();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to turn on push.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
      <button
        type="button"
        disabled={busy}
        onClick={() => void enable()}
        className="min-h-11 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy ? "Turning on..." : "Turn on push on this device"}
      </button>
      <p role="status" className="mt-2 text-sm text-slate-600">{status}</p>
    </section>
  );
}
