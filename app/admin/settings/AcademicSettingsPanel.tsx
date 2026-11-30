
"use client";

import { useCallback, useEffect, useState } from "react";

type Department = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
};

type Course = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  creditUnits: number;
  departmentId: number;
  isActive: boolean;
  sortOrder: number;
};

type AcademicLevel = {
  id: number;
  name: string;
  level: number;
  isActive: boolean;
  sortOrder: number;
};

type AcademicConfig = {
  academicYear: string;
  currentSemester: string;
  sessionStartDate: string;
  sessionEndDate: string;
};

type Tab = "DEPARTMENTS" | "COURSES" | "LEVELS" | "CONFIGURATION";

const defaultConfig: AcademicConfig = {
  academicYear: "",
  currentSemester: "First Semester",
  sessionStartDate: "",
  sessionEndDate: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500";

const buttonClass =
  "rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60";

export default function AcademicSettingsPanel() {
  const [tab, setTab] = useState<Tab>("DEPARTMENTS");

  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [levels, setLevels] = useState<AcademicLevel[]>([]);
  const [config, setConfig] = useState<AcademicConfig>(defaultConfig);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    code: "",
    description: "",
  });

  const [courseForm, setCourseForm] = useState({
    name: "",
    code: "",
    description: "",
    creditUnits: "0",
    departmentId: "",
  });

  const [levelForm, setLevelForm] = useState({
    name: "",
    level: "",
  });

  const [editingDepartment, setEditingDepartment] =
    useState<number | null>(null);

  const [editingCourse, setEditingCourse] =
    useState<number | null>(null);

  const [editingLevel, setEditingLevel] =
    useState<number | null>(null);

  const loadAcademicData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const responses = await Promise.all([
        fetch("/api/admin/academic/departments", { cache: "no-store" }),
        fetch("/api/admin/academic/courses", { cache: "no-store" }),
        fetch("/api/admin/academic/levels", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);

      const results = await Promise.all(
        responses.map(async (response) => {
          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load academic data.");
          }

          return data;
        })
      );

      setDepartments(results[0].departments || []);
      setCourses(results[1].courses || []);
      setLevels(results[2].levels || []);

      const academicSetting = results[3].settings?.find(
        (item: { category: string; value: AcademicConfig }) =>
          item.category === "ACADEMIC"
      );

      if (academicSetting) {
        setConfig({
          ...defaultConfig,
          ...academicSetting.value,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load academic settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAcademicData();
  }, [loadAcademicData]);

  async function sendRequest(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body?: Record<string, unknown>
  ) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(url, {
        method,
        headers: body
          ? { "Content-Type": "application/json" }
          : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "The operation could not be completed.");
      }

      setNotice(data.message || "Changes saved successfully.");
      await loadAcademicData();

      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );

      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveConfig() {
    await sendRequest("/api/admin/settings", "POST", {
      category: "ACADEMIC",
      value: config,
    });
  }

  async function saveAcademicConfiguration() {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "ACADEMIC",
          value: config,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save academic configuration.");
      }

      setNotice("Academic configuration saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save configuration."
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveDepartment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const editing = editingDepartment !== null;

    const success = await sendRequest(
      editing
        ? `/api/admin/academic/departments/${editingDepartment}`
        : "/api/admin/academic/departments",
      editing ? "PATCH" : "POST",
      departmentForm
    );

    if (success) {
      setDepartmentForm({ name: "", code: "", description: "" });
      setEditingDepartment(null);
    }
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const editing = editingCourse !== null;

    const success = await sendRequest(
      editing
        ? `/api/admin/academic/courses/${editingCourse}`
        : "/api/admin/academic/courses",
      editing ? "PATCH" : "POST",
      {
        ...courseForm,
        creditUnits: Number(courseForm.creditUnits),
        departmentId: Number(courseForm.departmentId),
      }
    );

    if (success) {
      setCourseForm({
        name: "",
        code: "",
        description: "",
        creditUnits: "0",
        departmentId: "",
      });
      setEditingCourse(null);
    }
  }

  async function saveLevel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const editing = editingLevel !== null;

    const success = await sendRequest(
      editing
        ? `/api/admin/academic/levels/${editingLevel}`
        : "/api/admin/academic/levels",
      editing ? "PATCH" : "POST",
      {
        name: levelForm.name,
        level: Number(levelForm.level),
      }
    );

    if (success) {
      setLevelForm({ name: "", level: "" });
      setEditingLevel(null);
    }
  }

  function editDepartment(item: Department) {
    setDepartmentForm({
      name: item.name,
      code: item.code,
      description: item.description || "",
    });

    setEditingDepartment(item.id);
    setTab("DEPARTMENTS");
  }

  function editCourse(item: Course) {
    setCourseForm({
      name: item.name,
      code: item.code,
      description: item.description || "",
      creditUnits: String(item.creditUnits),
      departmentId: String(item.departmentId),
    });

    setEditingCourse(item.id);
    setTab("COURSES");
  }

  function editLevel(item: AcademicLevel) {
    setLevelForm({
      name: item.name,
      level: String(item.level),
    });

    setEditingLevel(item.id);
    setTab("LEVELS");
  }

  async function toggleStatus(
    type: "departments" | "courses" | "levels",
    item: Department | Course | AcademicLevel
  ) {
    await sendRequest(
      `/api/admin/academic/${type}/${item.id}`,
      "PATCH",
      { isActive: !item.isActive }
    );
  }

  async function deleteItem(
    type: "departments" | "courses" | "levels",
    item: Department | Course | AcademicLevel
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}"?`
    );

    if (!confirmed) return;

    await sendRequest(
      `/api/admin/academic/${type}/${item.id}`,
      "DELETE"
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "DEPARTMENTS", label: "Departments" },
    { id: "COURSES", label: "Courses" },
    { id: "LEVELS", label: "Academic Levels" },
    { id: "CONFIGURATION", label: "Session Configuration" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Departments</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {departments.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Courses</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {courses.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Academic Levels</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {levels.length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setError("");
              setNotice("");
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === item.id
                ? "bg-blue-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">
          Loading academic information...
        </p>
      ) : (
        <>
          {tab === "DEPARTMENTS" && (
            <section className="space-y-5">
              <h3 className="font-bold text-slate-900">
                {editingDepartment ? "Edit Department" : "Add Department"}
              </h3>

              <form onSubmit={saveDepartment} className="grid gap-4 sm:grid-cols-2">
                <input
                  className={inputClass}
                  placeholder="Department name"
                  value={departmentForm.name}
                  onChange={(e) => setDepartmentForm({
                    ...departmentForm,
                    name: e.target.value,
                  })}
                  required
                  maxLength={150}
                />

                <input
                  className={inputClass}
                  placeholder="Department code"
                  value={departmentForm.code}
                  onChange={(e) => setDepartmentForm({
                    ...departmentForm,
                    code: e.target.value.toUpperCase(),
                  })}
                  required
                  maxLength={20}
                />

                <textarea
                  className={`${inputClass} sm:col-span-2`}
                  placeholder="Department description (optional)"
                  value={departmentForm.description}
                  onChange={(e) => setDepartmentForm({
                    ...departmentForm,
                    description: e.target.value,
                  })}
                  maxLength={1000}
                  rows={3}
                />

                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={saving}>
                    {saving ? "Saving..." : editingDepartment ? "Update Department" : "Add Department"}
                  </button>

                  {editingDepartment !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDepartment(null);
                        setDepartmentForm({ name: "", code: "", description: "" });
                      }}
                      className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Department</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {departments.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="p-3 font-medium">{item.name}</td>
                        <td className="p-3">{item.code}</td>
                        <td className="p-3">{item.isActive ? "Active" : "Inactive"}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => editDepartment(item)} className="text-blue-700">Edit</button>
                            <button type="button" onClick={() => void toggleStatus("departments", item)} className="text-slate-600">{item.isActive ? "Deactivate" : "Activate"}</button>
                            <button type="button" onClick={() => void deleteItem("departments", item)} className="text-red-600">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {departments.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No departments have been added yet.
                  </p>
                )}
              </div>
            </section>
          )}

          {tab === "COURSES" && (
            <section className="space-y-5">
              <h3 className="font-bold text-slate-900">
                {editingCourse ? "Edit Course" : "Add Course"}
              </h3>

              <form onSubmit={saveCourse} className="grid gap-4 sm:grid-cols-2">
                <input
                  className={inputClass}
                  placeholder="Course name"
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  required
                  maxLength={150}
                />

                <input
                  className={inputClass}
                  placeholder="Course code"
                  value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })}
                  required
                  maxLength={20}
                />

                <select
                  className={inputClass}
                  value={courseForm.departmentId}
                  onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })}
                  required
                >
                  <option value="">Select department</option>
                  {departments.filter((item) => item.isActive).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>

                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  max="100"
                  placeholder="Credit units"
                  value={courseForm.creditUnits}
                  onChange={(e) => setCourseForm({ ...courseForm, creditUnits: e.target.value })}
                  required
                />

                <textarea
                  className={`${inputClass} sm:col-span-2`}
                  placeholder="Course description (optional)"
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  maxLength={1000}
                  rows={3}
                />

                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={saving || departments.filter((item) => item.isActive).length === 0}>
                    {saving ? "Saving..." : editingCourse ? "Update Course" : "Add Course"}
                  </button>

                  {editingCourse !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourse(null);
                        setCourseForm({ name: "", code: "", description: "", creditUnits: "0", departmentId: "" });
                      }}
                      className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Course</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Department</th>
                      <th className="p-3">Units</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="p-3 font-medium">{item.name}</td>
                        <td className="p-3">{item.code}</td>
                        <td className="p-3">{departments.find((d) => d.id === item.departmentId)?.name || "Unknown"}</td>
                        <td className="p-3">{item.creditUnits}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => editCourse(item)} className="text-blue-700">Edit</button>
                            <button type="button" onClick={() => void toggleStatus("courses", item)} className="text-slate-600">{item.isActive ? "Deactivate" : "Activate"}</button>
                            <button type="button" onClick={() => void deleteItem("courses", item)} className="text-red-600">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {courses.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No courses have been added yet.
                  </p>
                )}
              </div>
            </section>
          )}

          {tab === "LEVELS" && (
            <section className="space-y-5">
              <h3 className="font-bold text-slate-900">
                {editingLevel ? "Edit Academic Level" : "Add Academic Level"}
              </h3>

              <form onSubmit={saveLevel} className="grid gap-4 sm:grid-cols-2">
                <input
                  className={inputClass}
                  placeholder="Level name e.g. 100 Level"
                  value={levelForm.name}
                  onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })}
                  required
                  maxLength={100}
                />

                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  max="10000"
                  placeholder="Level number e.g. 100"
                  value={levelForm.level}
                  onChange={(e) => setLevelForm({ ...levelForm, level: e.target.value })}
                  required
                />

                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={saving}>
                    {saving ? "Saving..." : editingLevel ? "Update Level" : "Add Level"}
                  </button>

                  {editingLevel !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLevel(null);
                        setLevelForm({ name: "", level: "" });
                      }}
                      className="rounded-xl border border-slate-200 px-5 py-3 text-sm"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Level</th>
                      <th className="p-3">Number</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {levels.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="p-3 font-medium">{item.name}</td>
                        <td className="p-3">{item.level}</td>
                        <td className="p-3">{item.isActive ? "Active" : "Inactive"}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => editLevel(item)} className="text-blue-700">Edit</button>
                            <button type="button" onClick={() => void toggleStatus("levels", item)} className="text-slate-600">{item.isActive ? "Deactivate" : "Activate"}</button>
                            <button type="button" onClick={() => void deleteItem("levels", item)} className="text-red-600">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {levels.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No academic levels have been added yet.
                  </p>
                )}
              </div>
            </section>
          )}

          {tab === "CONFIGURATION" && (
            <section className="max-w-2xl space-y-5">
              <div>
                <h3 className="font-bold text-slate-900">
                  Academic Session Configuration
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Set the current academic year, semester and session dates.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Academic Year
                </label>
                <input
                  className={inputClass}
                  value={config.academicYear}
                  onChange={(e) => setConfig({ ...config, academicYear: e.target.value })}
                  placeholder="e.g. 2026/2027"
                  maxLength={20}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Current Semester
                </label>
                <select
                  className={inputClass}
                  value={config.currentSemester}
                  onChange={(e) => setConfig({ ...config, currentSemester: e.target.value })}
                >
                  <option>First Semester</option>
                  <option>Second Semester</option>
                  <option>Third Semester</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Session Start Date
                  </label>
                  <input
                    type="date"
                    className={inputClass}
                    value={config.sessionStartDate}
                    onChange={(e) => setConfig({ ...config, sessionStartDate: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Session End Date
                  </label>
                  <input
                    type="date"
                    className={inputClass}
                    value={config.sessionEndDate}
                    onChange={(e) => setConfig({ ...config, sessionEndDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={saveAcademicConfiguration}
                  disabled={saving}
                  className={buttonClass}
                >
                  {saving ? "Saving..." : "Save Academic Configuration"}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
