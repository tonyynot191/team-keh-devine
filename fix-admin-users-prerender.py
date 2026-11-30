from pathlib import Path

path = Path("app/api/admin/users/route.ts")
source = path.read_text(encoding="utf-8")

source = source.replace(
    '\nexport const dynamic = "force-dynamic";\n',
    '\n'
)

path.write_text(source, encoding="utf-8")
print("Removed the incompatible dynamic route configuration.")
