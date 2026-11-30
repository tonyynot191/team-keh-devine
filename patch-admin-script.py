from pathlib import Path

p = Path("create-admin-overview.py")
lines = p.read_text(encoding="utf-8").splitlines()

matches = [i for i, line in enumerate(lines) if line.startswith("anchor = ")]

if len(matches) != 1:
    raise RuntimeError(f"Expected one anchor definition, found {len(matches)}")

lines[matches[0]] = 'anchor = \'className="mb-8 flex flex-wrap items-center justify-between gap-4"\''

p.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("Dashboard anchor fixed.")
