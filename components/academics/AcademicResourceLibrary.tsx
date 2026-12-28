"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type AcademicResource = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  accessLevel: string;
  locked: boolean;
  fileUrl: string | null;
  fileName: string | null;
  mimeType: string | null;
  fileSizeBytes: number | null;
  departmentId: number | null;
  courseId: number | null;
  academicLevelId: number | null;
  semester: number | null;
  createdAt: string;
  publishedAt: string | null;
};

type Department = { id: number; name: string; code: string };
type Course = {
  id: number;
  name: string;
  code: string;
  departmentId: number;
  creditUnits: number;
};
type AcademicLevel = { id: number; name: string; level: number };

function formatSize(bytes: number | null) {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const categoryLabels: Record<string, string> = {
  LECTURE_MATERIAL: "Lecture materials",
  PAST_QUESTION: "Past questions",
  STUDY_GUIDE: "Study guides",
  REFERENCE: "Reference materials",
  OTHER: "Other resources",
};

const selectClass =
  "min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function AcademicResourceLibrary() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get("category");
  const [resources, setResources] = useState<AcademicResource[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [levels, setLevels] = useState<AcademicLevel[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(() =>
    requestedCategory && Object.prototype.hasOwnProperty.call(categoryLabels, requestedCategory)
      ? requestedCategory
      : ""
  );
  const [departmentId, setDepartmentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [semester, setSemester] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    let cancelled = false;

    async function loadLibrary() {
      setLoading(true);
      setError("");

      try {
        const [resourceResponse, filterResponse] = await Promise.all([
          fetch("/api/academics/resources", { cache: "no-store" }),
          fetch("/api/academics/filters", { cache: "force-cache" }),
        ]);

        if (!resourceResponse.ok) {
          throw new Error("The academic resource library could not be loaded.");
        }

        const resourceData = await resourceResponse.json();
        if (!resourceData?.success || !Array.isArray(resourceData.resources)) {
          throw new Error("The academic resource library returned an invalid response.");
        }

        let filterData: {
          success?: boolean;
          departments?: Department[];
          courses?: Course[];
          levels?: AcademicLevel[];
        } = {};

        if (filterResponse.ok) {
          filterData = await filterResponse.json();
        }

        if (cancelled) return;

        setResources(resourceData.resources);
        if (filterData.success) {
          setDepartments(Array.isArray(filterData.departments) ? filterData.departments : []);
          setCourses(Array.isArray(filterData.courses) ? filterData.courses : []);
          setLevels(Array.isArray(filterData.levels) ? filterData.levels : []);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Something went wrong while loading academic resources."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadLibrary();
    return () => {
      cancelled = true;
    };
  }, []);

  // Department, course, level and semester can also arrive through links,
  // for example from the Courses & Departments explorer.
  const requestedDepartment = searchParams.get("departmentId");
  const requestedCourse = searchParams.get("courseId");
  const requestedLevel = searchParams.get("academicLevelId");
  const requestedSemester = searchParams.get("semester");
  const librarySection = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Adjust the filters while rendering when the link changes, as React recommends.
  const linkedFilters = [requestedDepartment, requestedCourse, requestedLevel, requestedSemester].join("|");
  const [appliedFilters, setAppliedFilters] = useState("");
  if (appliedFilters !== linkedFilters) {
    setAppliedFilters(linkedFilters);
    const valid = (value: string | null) => (value && /^\d{1,9}$/.test(value) ? value : "");
    if (requestedDepartment !== null) setDepartmentId(valid(requestedDepartment));
    if (requestedCourse !== null) setCourseId(valid(requestedCourse));
    if (requestedLevel !== null) setLevelId(valid(requestedLevel));
    if (requestedSemester !== null) {
      setSemester(["1", "2", "3"].includes(requestedSemester) ? requestedSemester : "");
    }
  }

  // After client-side navigation, bring the library into view.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (window.location.hash === "#resource-library") {
      librarySection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [requestedCategory, requestedDepartment, requestedCourse, requestedLevel, requestedSemester]);

  useEffect(() => {
    const validCategories = new Set(Object.keys(categoryLabels));

    if (requestedCategory && validCategories.has(requestedCategory)) {
      setCategory(requestedCategory);
    } else {
      setCategory("");
    }
  }, [requestedCategory]);

  const visibleCourses = useMemo(
    () =>
      departmentId
        ? courses.filter((course) => String(course.departmentId) === departmentId)
        : courses,
    [courses, departmentId]
  );

  const filteredResources = useMemo(() => {
    const term = search.trim().toLowerCase();

    return resources.filter((resource) => {
      if (category && resource.category !== category) return false;
      if (departmentId && String(resource.departmentId ?? "") !== departmentId) return false;
      if (courseId && String(resource.courseId ?? "") !== courseId) return false;
      if (levelId && String(resource.academicLevelId ?? "") !== levelId) return false;
      if (semester && String(resource.semester ?? "") !== semester) return false;

      if (term) {
        const haystack = [
          resource.title,
          resource.description ?? "",
          resource.fileName ?? "",
          categoryLabels[resource.category] ?? resource.category,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [resources, search, category, departmentId, courseId, levelId, semester]);

  function changeDepartment(value: string) {
    setDepartmentId(value);
    setCourseId("");
  }

  function changeCategory(value: string) {
    setCategory(value);

    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("category", value);
    else params.delete("category");

    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}#resource-library`, {
      scroll: false,
    });
  }

  function resetFilters() {
    setSearch("");
    changeCategory("");
    setDepartmentId("");
    setCourseId("");
    setLevelId("");
    setSemester("");
  }

  return (
    <section
      ref={librarySection}
      id="resource-library"
      className="scroll-mt-24 bg-slate-50 px-5 py-20 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[3px] text-blue-700">
            Student resource library
          </p>
          <h2 className="mt-4 text-3xl font-black text-blue-950 sm:text-4xl">
            Find Materials for Your Courses
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            Browse published lecture materials, past questions, study guides and
            other learning resources shared by the academic team.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="sm:col-span-2 lg:col-span-3">
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Search resources
              </span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, description or file name..."
                className={selectClass}
                type="search"
              />
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Resource type
              </span>
              <select value={category} onChange={(event) => changeCategory(event.target.value)} className={selectClass}>
                <option value="">All resource types</option>
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Department
              </span>
              <select value={departmentId} onChange={(event) => changeDepartment(event.target.value)} className={selectClass}>
                <option value="">All departments</option>
                {departments.map((item) => (
                  <option key={item.id} value={item.id}>{item.name} ({item.code})</option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Course
              </span>
              <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className={selectClass}>
                <option value="">All courses</option>
                {visibleCourses.map((item) => (
                  <option key={item.id} value={item.id}>{item.code} — {item.name}</option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Academic level
              </span>
              <select value={levelId} onChange={(event) => setLevelId(event.target.value)} className={selectClass}>
                <option value="">All levels</option>
                {levels.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-xs font-bold text-slate-600">
                Semester
              </span>
              <select value={semester} onChange={(event) => setSemester(event.target.value)} className={selectClass}>
                <option value="">All semesters</option>
                <option value="1">First semester</option>
                <option value="2">Second semester</option>
                <option value="3">Other / special</option>
              </select>
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
              >
                Clear filters
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-600" aria-live="polite">
            {loading ? "Loading resources…" : `${filteredResources.length} resource${filteredResources.length === 1 ? "" : "s"} found`}
          </p>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            Free resources
          </span>
        </div>

        {loading && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading academic resources">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-full rounded bg-slate-100" />
                <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
                <div className="mt-6 h-10 rounded-lg bg-slate-100" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
            {error}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ml-2 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && filteredResources.length === 0 && (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-lg font-extrabold text-slate-900">No matching resources yet</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Try changing your filters, or check back when the academic team publishes more materials.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-blue-900 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !error && filteredResources.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((resource) => (
              <article key={resource.id} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-extrabold text-blue-800">
                    {categoryLabels[resource.category] ?? "Academic resource"}
                  </span>
                  {resource.locked ? (
                    <span className="text-[11px] font-bold text-amber-700">PREMIUM</span>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-700">FREE</span>
                  )}
                </div>
                <h3 className="mt-4 text-lg font-extrabold leading-snug text-slate-950">
                  {resource.title}
                </h3>
                {resource.description && (
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
                    {resource.description}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                  {resource.semester && <span>Semester {resource.semester}</span>}
                  {resource.fileName && <span className="break-all">{resource.fileName}</span>}
                  {resource.fileSizeBytes ? <span>{formatSize(resource.fileSizeBytes)}</span> : null}
                </div>
                {resource.locked || !resource.fileUrl ? (
                  <p
                    aria-disabled="true"
                    className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-bold text-amber-900"
                  >
                    Locked — premium access is not available yet
                  </p>
                ) : (
                  <a
                    href={resource.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
                  >
                    Open resource <span aria-hidden="true" className="ml-2">↗</span>
                  </a>
                )}
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                Premium library
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-amber-950">
                Premium resources are not available yet
              </h3>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-amber-900">
                Premium access will be introduced when the platform's payment and
                secure file-delivery systems are ready. No payment is being requested
                or accepted for academic resources at this stage.
              </p>
            </div>
            <span className="w-fit shrink-0 rounded-full border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900">
              Coming later
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}


