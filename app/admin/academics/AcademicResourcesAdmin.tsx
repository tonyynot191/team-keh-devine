"use client";

import { useCallback, useEffect, useState } from "react";

type Resource = {
  id: number; title: string; slug: string; description: string | null;
  category: string; fileUrl: string; fileName: string | null; mimeType: string | null;
  fileSizeBytes: number | null; accessLevel: string; status: string;
  sortOrder: number; createdAt: string; departmentId: number | null;
  courseId: number | null; academicLevelId: number | null; semester: number | null;
};
type Department = { id: number; name: string; code: string };
type Course = { id: number; name: string; code: string; departmentId: number };
type Level = { id: number; name: string; level: number };
const categories = [
  ["LECTURE_MATERIAL", "Lecture material"], ["PAST_QUESTION", "Past questions"],
  ["STUDY_GUIDE", "Study guide"], ["REFERENCE", "Reference"], ["OTHER", "Other"],
];
const blank = { title: "", description: "", category: "LECTURE_MATERIAL", fileUrl: "", fileName: "", mimeType: "", fileSizeBytes: "", accessLevel: "FREE", status: "DRAFT", sortOrder: "0", departmentId: "", courseId: "", academicLevelId: "", semester: "" };

export default function AcademicResourcesAdmin({ fixedCategory }: { fixedCategory?: string }) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [form, setForm] = useState({ ...blank, category: fixedCategory || blank.category });
  const [editing, setEditing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyResourceId, setBusyResourceId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fCategory, setFCategory] = useState("");
  const [fAccess, setFAccess] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resourceResponse, departmentResponse, courseResponse, levelResponse] = await Promise.all([
        fetch("/api/admin/academic/resources", { cache: "no-store" }),
        fetch("/api/admin/academic/departments", { cache: "no-store" }),
        fetch("/api/admin/academic/courses", { cache: "no-store" }),
        fetch("/api/admin/academic/levels", { cache: "no-store" }),
      ]);
      const [data, departmentData, courseData, levelData] = await Promise.all([
        resourceResponse.json(), departmentResponse.json(), courseResponse.json(), levelResponse.json(),
      ]);
      if (!resourceResponse.ok || !data.success) throw new Error(data.message || "Unable to load resources.");
      setResources(data.resources);
      if (departmentResponse.ok) setDepartments(departmentData.departments || []);
      if (courseResponse.ok) setCourses(courseData.courses || []);
      if (levelResponse.ok) setLevels(levelData.levels || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load resources."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = resources.filter(item => {
    if (fixedCategory && item.category !== fixedCategory) return false;
    const term = query.trim().toLowerCase();
    return (!fStatus || item.status === fStatus) && (!fCategory || item.category === fCategory) &&
      (!fAccess || item.accessLevel === fAccess) &&
      (!term || [item.title, item.slug, item.description || "", item.fileName || ""].join(" ").toLowerCase().includes(term));
  });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(editing ? `/api/admin/academic/resources/${editing}` : "/api/admin/academic/resources", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          category: fixedCategory || form.category,
          sortOrder: Number(form.sortOrder),
          fileName: form.fileName.trim() || null,
          mimeType: form.mimeType.trim() || null,
          fileSizeBytes: form.fileSizeBytes ? Number(form.fileSizeBytes) : null,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
          courseId: form.courseId ? Number(form.courseId) : null,
          academicLevelId: form.academicLevelId ? Number(form.academicLevelId) : null,
          semester: form.semester ? Number(form.semester) : null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to save resource.");
      setNotice(editing ? "Resource updated." : "Resource created.");
      setForm(blank); setEditing(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save resource."); }
    finally { setSaving(false); }
  }

  function edit(item: Resource) {
    setEditing(item.id);
    setForm({ title: item.title, description: item.description || "", category: item.category,
      fileUrl: item.fileUrl, fileName: item.fileName || "", mimeType: item.mimeType || "",
      fileSizeBytes: item.fileSizeBytes ? String(item.fileSizeBytes) : "", accessLevel: item.accessLevel, status: item.status, sortOrder: String(item.sortOrder),
      departmentId: item.departmentId ? String(item.departmentId) : "", courseId: item.courseId ? String(item.courseId) : "",
      academicLevelId: item.academicLevelId ? String(item.academicLevelId) : "", semester: item.semester ? String(item.semester) : "" });
    setNotice(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(item: Resource) {
    if (busyResourceId !== null) return;
    if (!window.confirm(`Permanently delete "${item.title}"? This cannot be undone. Consider archiving it instead.`)) return;
    setBusyResourceId(item.id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/academic/resources/${item.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to delete resource.");
      setNotice("Resource permanently deleted."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete resource."); }
    finally { setBusyResourceId(null); }
  }

  async function setStatus(item: Resource, status: string) {
    if (busyResourceId !== null) return;
    setBusyResourceId(item.id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/academic/resources/${item.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to change status.");
      setNotice(`Resource ${status.toLowerCase()}.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to change status."); }
    finally { setBusyResourceId(null); }
  }

  const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700">{fixedCategory === "PAST_QUESTION" ? "Past question library" : "Academic content"}</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">{editing ? (fixedCategory === "PAST_QUESTION" ? "Edit past question" : "Edit academic resource") : fixedCategory === "PAST_QUESTION" ? "Add past question" : "Add academic resource"}</h2>
          <p className="mt-1 text-sm text-slate-500">{fixedCategory === "PAST_QUESTION" ? "Add and organise past-question resources by department, course, level and semester. Manage visibility and publication status." : "Add a resource link and control whether it is free or marked as premium."}</p>
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-semibold text-slate-700 sm:col-span-2">Resource title
            <input className={input} required maxLength={180} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700 sm:col-span-2">Description
            <textarea className={input} rows={3} maxLength={3000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </label>
          {!fixedCategory && <label className="space-y-1 text-sm font-semibold text-slate-700">Category
            <select className={input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>}
          <label className="space-y-1 text-sm font-semibold text-slate-700">Access
            <select className={input} value={form.accessLevel} onChange={e => setForm({ ...form, accessLevel: e.target.value })}>
              <option value="FREE">Free</option><option value="PREMIUM">Premium (locked until payments are added)</option>
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700 sm:col-span-2">HTTPS resource URL
            <input className={input} type="url" required placeholder="https://..." value={form.fileUrl} onChange={e => setForm({ ...form, fileUrl: e.target.value })} />
            <span className="block text-xs font-normal text-slate-500">Use a trusted HTTPS URL for free resources only. Do not put private or paid-only file URLs here yet; protected storage is planned for Phase 2.</span>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">File name (optional)
            <input className={input} maxLength={255} placeholder="notes-week-1.pdf" value={form.fileName} onChange={e => setForm({ ...form, fileName: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-sm font-semibold text-slate-700">File type
              <input className={input} maxLength={120} placeholder="application/pdf" value={form.mimeType} onChange={e => setForm({ ...form, mimeType: e.target.value })} />
            </label>
            <label className="space-y-1 text-sm font-semibold text-slate-700">Size (bytes)
              <input className={input} type="number" min="0" step="1" value={form.fileSizeBytes} onChange={e => setForm({ ...form, fileSizeBytes: e.target.value })} />
            </label>
          </div>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Department
            <select className={input} value={form.departmentId} onChange={e => setForm({ ...form, departmentId: e.target.value, courseId: "" })}>
              <option value="">All departments / not assigned</option>
              {departments.map(item => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Course
            <select className={input} value={form.courseId} onChange={e => setForm({ ...form, courseId: e.target.value })}>
              <option value="">All courses / not assigned</option>
              {courses.filter(item => !form.departmentId || item.departmentId === Number(form.departmentId)).map(item => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Academic level
            <select className={input} value={form.academicLevelId} onChange={e => setForm({ ...form, academicLevelId: e.target.value })}>
              <option value="">All levels / not assigned</option>
              {levels.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Semester
            <select className={input} value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}>
              <option value="">Any semester</option><option value="1">First semester</option><option value="2">Second semester</option><option value="3">Other / special</option>
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Publication status
            <select className={input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Display order
            <input className={input} type="number" min="0" step="1" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} />
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button disabled={saving} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : editing ? "Save changes" : "Create resource"}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(blank); }} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700">Cancel edit</button>}
          </div>
        </form>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-700">{notice}</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900">{fixedCategory === "PAST_QUESTION" ? "Past questions" : "Academic resources"}</h2><p className="text-sm text-slate-500">{visible.length} {fixedCategory === "PAST_QUESTION" ? "past-question" : "academic resource"} record{visible.length === 1 ? "" : "s"}</p></div>
          <button disabled={loading} onClick={() => void load()} className="rounded-lg border border-slate-300 disabled:opacity-50 px-3 py-2 text-sm font-semibold text-slate-700">Refresh</button>
        </div>
        <div className={`mb-4 grid gap-3 ${fixedCategory ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
          <input aria-label="Search resources" type="search" placeholder="Search title, slug or file" className={input + " sm:col-span-2"} value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Filter by status" className={input} value={fStatus} onChange={e => setFStatus(e.target.value)}>
            <option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
          </select>
          {!fixedCategory && <select aria-label="Filter by category" className={input} value={fCategory} onChange={e => setFCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>}
          <select aria-label="Filter by access" className={input} value={fAccess} onChange={e => setFAccess(e.target.value)}>
            <option value="">Free and premium</option><option value="FREE">Free</option><option value="PREMIUM">Premium</option>
          </select>
          <button type="button" onClick={() => { setQuery(""); setFStatus(""); setFCategory(""); setFAccess(""); }} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Clear filters</button>
        </div>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading resources...</p> :
          visible.length === 0 && fixedCategory && resources.every(item => item.category !== fixedCategory) ? <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">No past questions have been added yet. Create the first one above.</p> :
          resources.length === 0 ? <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">No academic resources yet. Create the first one above.</p> :
          visible.length === 0 ? <p className="rounded-xl bg-slate-50 p-6 text-sm text-slate-500">No resources match these filters.</p> :
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500"><th className="px-3 py-3">Resource</th>{!fixedCategory && <th className="px-3 py-3">Category</th>}<th className="px-3 py-3">Access</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Actions</th></tr></thead>
            <tbody>{visible.map(item => <tr key={item.id} className="border-b border-slate-100 last:border-0">
              <td className="px-3 py-4"><p className="font-semibold text-slate-900">{item.title}</p><p className="text-[11px] text-slate-400">{item.slug}</p><a href={item.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-700 hover:underline">Open resource</a></td>
              {!fixedCategory && <td className="px-3 py-4 text-slate-600">{categories.find(([v]) => v === item.category)?.[1] || item.category}</td>}
              <td className="px-3 py-4"><span className={item.accessLevel === "FREE" ? "rounded-full bg-green-50 px-2 py-1 text-xs font-bold text-green-700" : "rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700"}>{item.accessLevel}</span></td>
              <td className="px-3 py-4"><select aria-label={`Status for ${item.title}`} className="rounded-lg border border-slate-300 px-2 py-1" value={item.status} disabled={busyResourceId !== null} onChange={e => void setStatus(item, e.target.value)}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></td>
              <td className="px-3 py-4"><div className="flex gap-2"><button onClick={() => edit(item)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button disabled={busyResourceId !== null} onClick={() => void remove(item)} className="rounded-lg border border-red-200 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-red-700">Delete</button></div></td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
