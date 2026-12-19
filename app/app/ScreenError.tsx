"use client";

import { catchError, type ErrorInfo } from "next/error";

// Contains a failure to one screen. Redirects still pass through.
function ScreenError({ name }: { name: string }, { retry }: ErrorInfo) {
  return (
    <div role="alert" className="m-4 rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <p className="text-sm font-semibold text-slate-700">{name} could not be loaded.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-3 min-h-11 px-4 text-sm font-bold text-blue-700"
      >
        Try again
      </button>
    </div>
  );
}

export default catchError(ScreenError);
