import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAppUser, getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };
const CATEGORIES = new Set(["LECTURE_MATERIAL", "PAST_QUESTION", "STUDY_GUIDE", "REFERENCE", "OTHER"]);

async function admin() {
  const user = (await getAuthenticatedAppUser()) ?? (await getAuthenticatedUser());
  if (!user) return { user: null, status: 401 };
  if (user.role !== "ADMIN") return { user: null, status: 403 };
  return { user, status: 200 };
}
function reply(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers });
}
function isValidHttpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password; } catch { return false; }
}
function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}
function validOptionalId(value: unknown): value is number | null {
  return value === null || value === undefined ||
    (typeof value === "number" && Number.isSafeInteger(value) && value > 0);
}
function validate(data: Record<string, unknown>) {
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const category = typeof data.category === "string" ? data.category : "";
  const fileUrl = typeof data.fileUrl === "string" ? data.fileUrl.trim() : "";
  const accessLevel = data.accessLevel === undefined ? "FREE" : data.accessLevel;
  const status = data.status === undefined ? "DRAFT" : data.status;
  const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;
  const semester = data.semester === "" || data.semester === undefined ? null : data.semester;
  if ((data.fileSizeBytes !== undefined && data.fileSizeBytes !== null && (typeof data.fileSizeBytes !== "number" || !Number.isSafeInteger(data.fileSizeBytes) || data.fileSizeBytes < 0)) ||
      (data.fileName !== undefined && data.fileName !== null && (typeof data.fileName !== "string" || data.fileName.length > 255)) ||
      (data.mimeType !== undefined && data.mimeType !== null && (typeof data.mimeType !== "string" || data.mimeType.length > 120 || (data.mimeType.trim() !== "" && !/^[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+$/.test(data.mimeType.trim())))) ||
      !title || title.length > 180 || description.length > 3000 ||
      !CATEGORIES.has(category) || !["FREE", "PREMIUM"].includes(String(accessLevel)) ||
      !["DRAFT", "PUBLISHED", "ARCHIVED"].includes(String(status)) ||
      typeof fileUrl !== "string" || fileUrl.length > 2048 ||
      !isValidHttpsUrl(fileUrl) ||
      typeof sortOrder !== "number" || !Number.isSafeInteger(sortOrder) || sortOrder < 0 ||
      (semester !== null && (typeof semester !== "number" || !Number.isInteger(semester) || semester < 1 || semester > 3)) ||
      !validOptionalId(data.departmentId) || !validOptionalId(data.courseId) ||
      !validOptionalId(data.academicLevelId)) return null;
  return { title, description: description || null, category, fileUrl, accessLevel: String(accessLevel),
    status: String(status), sortOrder, semester: semester as number | null,
    departmentId: (data.departmentId ?? null) as number | null,
    courseId: (data.courseId ?? null) as number | null,
    academicLevelId: (data.academicLevelId ?? null) as number | null,
    fileName: typeof data.fileName === "string" ? data.fileName.trim().slice(0, 255) || null : null,
    mimeType: typeof data.mimeType === "string" ? data.mimeType.trim().slice(0, 120) || null : null,
    fileSizeBytes: data.fileSizeBytes === undefined || data.fileSizeBytes === null ? null : typeof data.fileSizeBytes === "number" && Number.isSafeInteger(data.fileSizeBytes) && data.fileSizeBytes >= 0 ? data.fileSizeBytes : null };
}

export async function GET() {
  const access = await admin();
  if (!access.user) return reply({ success: false, message: "Administrator access required." }, access.status);
  try {
    const resources = await db.orm.public.AcademicResource.all();
    resources.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
    return reply({ success: true, resources });
  } catch (error) {
    console.error("Academic resources admin GET failed:", error);
    return reply({ success: false, message: "Unable to load academic resources. Run the Academic Phase 1 migration and contract generation first." }, 503);
  }
}

export async function POST(request: NextRequest) {
  const access = await admin();
  if (!access.user) return reply({ success: false, message: "Administrator access required." }, access.status);
  try {
    const raw: unknown = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return reply({ success: false, message: "Invalid resource details." }, 400);
    const data = validate(raw as Record<string, unknown>);
    if (!data) return reply({ success: false, message: "Check the title, category, HTTPS file URL, access level, status and course details." }, 400);
    if (data.departmentId && !await db.orm.public.Department.where({ id: data.departmentId }).first()) return reply({ success: false, message: "Department not found." }, 400);
    if (data.courseId) {
      if (data.departmentId === null) {
        return reply({ success: false, message: "Select the department that contains the selected course." }, 400);
      }
      const course = await db.orm.public.Course.where({ id: data.courseId }).first();
      if (!course) return reply({ success: false, message: "Course not found." }, 400);
      if (course.departmentId !== data.departmentId) {
        return reply({ success: false, message: "The selected course does not belong to the selected department." }, 400);
      }
    }
    if (data.academicLevelId && !await db.orm.public.AcademicLevel.where({ id: data.academicLevelId }).first()) return reply({ success: false, message: "Academic level not found." }, 400);
    const slugBase = slugify(String(data.title)) || "academic-resource";
    const slug = `${slugBase}-${Date.now().toString(36)}`;
    const resource = await db.orm.public.AcademicResource.create({
      ...data, slug, createdById: access.user.id,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
    });
    return reply({ success: true, message: "Academic resource created.", resource }, 201);
  } catch (error) {
    console.error("Academic resource creation failed:", error);
    return reply({ success: false, message: "Unable to create academic resource." }, 500);
  }
}
