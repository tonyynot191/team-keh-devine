export default function StudioUnavailable() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-6 py-16">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
          !
        </div>

        <h1 className="text-2xl font-bold text-slate-900">
          Website Studio is temporarily unavailable
        </h1>

        <p className="mt-4 leading-7 text-slate-600">
          Website Studio is temporarily disabled by the platform administrator.
          Your saved website projects and content remain محفوظ and will be
          available again when the Studio is reactivated.
        </p>

        <a
          href="/"
          className="mt-7 inline-flex rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Return to Home
        </a>
      </div>
    </main>
  );
}
