from pathlib import Path

p = Path("app/admin/page.tsx")
s = p.read_text(encoding="utf-8")

if 'import { Suspense } from "react";' not in s:
    s = 'import { Suspense } from "react";\n' + s

old = "export default async function AdminPage() {"
new = "async function AdminContent() {"

if s.count(old) != 1:
    raise RuntimeError("Could not safely locate the AdminPage function.")

wrapper = '''

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">
            Loading administration...
          </p>
        </main>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
'''

s = s.replace(old, new, 1).rstrip() + wrapper
p.write_text(s, encoding="utf-8")

print("Admin database and session access now run inside Suspense.")
