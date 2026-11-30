from pathlib import Path

path = Path("app/api/admin/websites/[id]/route.ts")
source = path.read_text(encoding="utf-8")

old = '''    const updated = await db.orm.public.Website
      .where({ id })
      .first();

    return Response.json(
'''

new = '''    const updated = await db.orm.public.Website
      .where({ id })
      .first();

    if (!updated) {
      return Response.json(
        { success: false, message: "Website project could not be found after updating." },
        { status: 404, headers }
      );
    }

    return Response.json(
'''

if old not in source:
    raise RuntimeError("Could not locate the expected updated website lookup.")

path.write_text(source.replace(old, new, 1), encoding="utf-8")
print("Added null check for updated website.")
