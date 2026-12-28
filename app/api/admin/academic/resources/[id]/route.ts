import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };
const categories = new Set(["LECTURE_MATERIAL", "PAST_QUESTION", "STUDY_GUIDE", "REFERENCE", "OTHER"]);
const statuses = new Set(["DRAFT", "PUBLISHED", "ARCHIVED"]);
const accesses = new Set(["FREE", "PREMIUM"]);
const patchFields = new Set(["title", "description", "category", "fileUrl", "accessLevel", "status", "departmentId", "courseId", "academicLevelId", "semester", "sortOrder", "fileName", "mimeType", "fileSizeBytes"]);
function isValidHttpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password; }
  catch { return false; }
}
async function authorize() {
  const user = await getAuthenticatedUser();
  if (!user) return { user: null, status: 401 };
  if (user.role !== "ADMIN") return { user: null, status: 403 };
  return { user, status: 200 };
}
function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers }); }

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const access = await authorize();
  if (!access.user) return json({ success: false, message: "Administrator access required." }, access.status);
  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) return json({ success: false, message: "Invalid resource ID." }, 400);
  try {
    const current = await db.orm.public.AcademicResource.where({ id }).first();
    if (!current) return json({ success: false, message: "Resource not found." }, 404);
    const raw: unknown = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return json({ success: false, message: "Invalid resource details." }, 400);
    const body = raw as Record<string, unknown>;
    const unknownField = Object.keys(body).find((key) => !patchFields.has(key));
    if (unknownField) return json({ success: false, message: `Unsupported field: ${unknownField}.` }, 400);
    const update: Record<string, unknown> = {};
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 180) return json({ success: false, message: "Title is required and must be under 180 characters." }, 400);
      update.title = body.title.trim();
    }
    if (body.description !== undefined) {
      if (typeof body.description !== "string" || body.description.length > 3000) return json({ success: false, message: "Description must be under 3,000 characters." }, 400);
      update.description = body.description.trim() || null;
    }
    if (body.category !== undefined) {
      if (typeof body.category !== "string" || !categories.has(body.category)) return json({ success: false, message: "Invalid resource category." }, 400);
      update.category = body.category;
    }
    if (body.fileUrl !== undefined) {
      if (typeof body.fileUrl !== "string" || !isValidHttpsUrl(body.fileUrl.trim()) || body.fileUrl.length > 2048) return json({ success: false, message: "A valid HTTPS file URL is required." }, 400);
      update.fileUrl = body.fileUrl.trim();
    }
    if (body.accessLevel !== undefined) {
      if (typeof body.accessLevel !== "string" || !accesses.has(body.accessLevel)) return json({ success: false, message: "Invalid access level." }, 400);
      update.accessLevel = body.accessLevel;
    }
    if (body.status !== undefined) {
      if (typeof body.status !== "string" || !statuses.has(body.status)) return json({ success: false, message: "Invalid publication status." }, 400);
      update.status = body.status;
      update.publishedAt = body.status === "PUBLISHED" ? current.publishedAt || new Date() : null;
    }
    for (const key of ["departmentId", "courseId", "academicLevelId"] as const) {
      if (body[key] !== undefined) {
        const value = body[key];
        if (value !== null && (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1)) return json({ success: false, message: `Invalid ${key}.` }, 400);
        if (value !== null) {
          const related = key === "departmentId"
            ? await db.orm.public.Department.where({ id: value as number }).first()
            : key === "courseId"
              ? await db.orm.public.Course.where({ id: value as number }).first()
              : await db.orm.public.AcademicLevel.where({ id: value as number }).first();
          if (!related) return json({ success: false, message: `${key} does not exist.` }, 400);
        }
        update[key] = value;
      }
    }
    if (body.semester !== undefined) {
      if (body.semester !== null && (typeof body.semester !== "number" || !Number.isInteger(body.semester) || body.semester < 1 || body.semester > 3)) return json({ success: false, message: "Semester must be 1, 2, 3 or blank." }, 400);
      update.semester = body.semester;
    }
    if (body.sortOrder !== undefined) {
      if (typeof body.sortOrder !== "number" || !Number.isSafeInteger(body.sortOrder) || body.sortOrder < 0) return json({ success: false, message: "Invalid sort order." }, 400);
      update.sortOrder = body.sortOrder;
    }
    if (body.fileName !== undefined) {
      if (body.fileName !== null && (typeof body.fileName !== "string" || body.fileName.length > 255)) return json({ success: false, message: "File name must be 255 characters or fewer." }, 400);
      update.fileName = typeof body.fileName === "string" ? body.fileName.trim() || null : null;
    }
    if (body.mimeType !== undefined) {
      if (body.mimeType !== null && (typeof body.mimeType !== "string" || body.mimeType.length > 120 || (body.mimeType.trim() !== "" && !/^[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+$/.test(body.mimeType.trim())))) return json({ success: false, message: "Enter a valid MIME type of 120 characters or fewer." }, 400);
      update.mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() || null : null;
    }
    if (body.fileSizeBytes !== undefined) {
      if (body.fileSizeBytes !== null && (typeof body.fileSizeBytes !== "number" || !Number.isSafeInteger(body.fileSizeBytes) || body.fileSizeBytes < 0)) return json({ success: false, message: "File size must be a non-negative whole number." }, 400);
      update.fileSizeBytes = body.fileSizeBytes;
    }
    const departmentId = Object.prototype.hasOwnProperty.call(update, "departmentId") ? update.departmentId as number | null : current.departmentId;
    const courseId = Object.prototype.hasOwnProperty.call(update, "courseId") ? update.courseId as number | null : current.courseId;
    if (courseId !== null && departmentId === null) {
      return json({ success: false, message: "Select the department that contains the selected course." }, 400);
    }
    if (courseId !== null && departmentId !== null) {
      const course = await db.orm.public.Course.where({ id: courseId }).first();
      if (!course || course.departmentId !== departmentId) return json({ success: false, message: "The selected course does not belong to the selected department." }, 400);
    }
    const resource = Object.keys(update).length
      ? await db.orm.public.AcademicResource.where({ id }).update(update as any)
      : current;
    const saved = await db.orm.public.AcademicResource.where({ id }).first();
    return json({ success: true, message: "Academic resource updated.", resource: saved || resource });
  } catch (error) {
    console.error("Academic resource update failed:", error);
    return json({ success: false, message: "Unable to update academic resource." }, 500);
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const access = await authorize();
  if (!access.user) return json({ success: false, message: "Administrator access required." }, access.status);
  const id = Number((await context.params).id);
  if (!Number.isSafeInteger(id) || id < 1) return json({ success: false, message: "Invalid resource ID." }, 400);
  try {
    const resource = await db.orm.public.AcademicResource.where({ id }).first();
    if (!resource) return json({ success: false, message: "Resource not found." }, 404);
    await db.orm.public.AcademicResource.where({ id }).delete();
    return json({ success: true, message: "Academic resource deleted." });
  } catch (error) {
    console.error("Academic resource deletion failed:", error);
    return json({ success: false, message: "Unable to delete academic resource." }, 500);
  }
}
