from pathlib import Path

path = Path("app/admin/page.tsx")
content = path.read_text(encoding="utf-8-sig")

old_item = '              ["Content Management", "Manage announcements, events and pages."],'
new_item = old_item + '\n              ["Attendee Management", "Review registrations and verify event tickets."],'

if '["Attendee Management"' not in content:
    if old_item not in content:
        raise SystemExit("Could not find the module list entry.")
    content = content.replace(old_item, new_item, 1)

old_branch = ''') : (
  <p className="mt-4 text-xs font-semibold text-blue-700">
    Planned module
  </p>
)'''

new_branch = ''') : title === "Attendee Management" ? (
  <Link
    href="/admin/attendees"
    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
  >
    Open Attendee Management
  </Link>
) : (
  <p className="mt-4 text-xs font-semibold text-blue-700">
    Planned module
  </p>
)'''

if 'href="/admin/attendees"' not in content:
    if old_branch not in content:
        raise SystemExit("Could not find the fallback module branch.")
    content = content.replace(old_branch, new_branch, 1)

path.write_text(content, encoding="utf-8")
print("Attendee Management link added successfully.")
