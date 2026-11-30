from pathlib import Path

p = Path("app/admin/page.tsx")
s = p.read_text(encoding="utf-8")

line = 'export const dynamic = "force-dynamic";'

if s.count(line) != 1:
    raise RuntimeError("Expected exactly one dynamic configuration line.")

p.write_text(s.replace(line + "\n", "", 1), encoding="utf-8")
print("Removed incompatible dynamic route configuration.")
