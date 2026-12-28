"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Department = { id: number; name: string; code: string };
type Course = { id: number; name: string; code: string; departmentId: number; creditUnits: number };
type Level = { id: number; name: string; level: number };

export default function CoursesExplorer({ basePath }: { basePath: string }) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/academics/filters");
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) throw new Error("Courses and departments could not be loaded.");
        if (cancelled) return;
        setDepartments(Array.isArray(data.departments) ? data.departments : []);
        setCourses(Array.isArray(data.courses) ? data.courses : []);
        setLevels(Array.isArray(data.levels) ? data.levels : []);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Courses and departments could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = useMemo(
    () => (selected ? courses.filter((course) => String(course.departmentId) === selected) : []),
    [courses, selected]
  );

  return (
    <section id="courses" className="scroll-mt-24 bg-white px-5 py-16 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-center text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
          Courses &amp; departments
        </p>
        <h2 className="mt-3 text-center text-3xl font-black text-blue-950">Explore your department</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          Choose a department to see its courses, then jump straight to the resources for any course.
        </p>

        {loading && <p className="mt-8 text-center text-sm text-slate-500">Loading departments…</p>}
        {!loading && error && (
          <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">{error}</p>
        )}
        {!loading && !error && departments.length === 0 && (
          <p className="mt-8 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">
            Departments and courses have not been added yet.
          </p>
        )}

        {!loading && !error && departments.length > 0 && (
          <>
            <div className="mt-8 flex flex-wrap justify-center gap-2" role="group" aria-label="Departments">
              {departments.map((department) => (
                <button
                  key={department.id}
                  type="button"
                  aria-pressed={selected === String(department.id)}
                  onClick={() => setSelected(selected === String(department.id) ? "" : String(department.id))}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm font-bold transition ${
                    selected === String(department.id)
                      ? "border-blue-900 bg-blue-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                  }`}
                >
                  {department.name}
                </button>
              ))}
            </div>

            {selected && (
              <div className="mt-6">
                {shown.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">
                    No courses have been added for this department yet.
                  </p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {shown.map((course) => (
                      <li key={course.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-blue-900">{course.code}</p>
                          <p className="break-words font-semibold text-slate-900">{course.name}</p>
                          {course.creditUnits > 0 && (
                            <p className="text-xs text-slate-500">{course.creditUnits} credit unit{course.creditUnits === 1 ? "" : "s"}</p>
                          )}
                        </div>
                        <Link
                          href={`${basePath}?departmentId=${course.departmentId}&courseId=${course.id}#resource-library`}
                          className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-blue-200 px-3 text-sm font-bold text-blue-800"
                        >
                          Resources
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {levels.length > 0 && (
              <div className="mt-8 text-center">
                <p className="text-sm font-bold text-slate-700">Browse by level</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {levels.map((level) => (
                    <Link
                      key={level.id}
                      href={`${basePath}?academicLevelId=${level.id}#resource-library`}
                      className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:border-blue-300"
                    >
                      {level.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
