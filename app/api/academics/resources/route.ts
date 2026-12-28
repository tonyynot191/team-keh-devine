import { connection, NextRequest, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "private, no-store" };
const allowedCategories = new Set([
  "LECTURE_MATERIAL",
  "PAST_QUESTION",
  "STUDY_GUIDE",
  "REFERENCE",
  "OTHER",
]);

function idParam(value: string | null) {
  if (value === null || value === "") return undefined;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null; // null = invalid
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const params = request.nextUrl.searchParams;
    const category = params.get("category");
    const departmentId = idParam(params.get("departmentId"));
    const courseId = idParam(params.get("courseId"));
    const academicLevelId = idParam(params.get("academicLevelId"));
    const semester = idParam(params.get("semester"));

    if (
      (category && !allowedCategories.has(category)) ||
      departmentId === null ||
      courseId === null ||
      academicLevelId === null ||
      semester === null
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid filter." },
        { status: 400, headers }
      );
    }

    const all = await db.orm.public.AcademicResource.all();
    const resources = all
      // Only published resources are ever listed.
      .filter(
        (item) =>
          item.status === "PUBLISHED" &&
          (!category || item.category === category) &&
          (departmentId === undefined || item.departmentId === departmentId) &&
          (courseId === undefined || item.courseId === courseId) &&
          (academicLevelId === undefined || item.academicLevelId === academicLevelId) &&
          (semester === undefined || item.semester === semester)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title))
      .map((item) => {
        const locked = item.accessLevel !== "FREE";

        return {
          id: item.id,
          title: item.title,
          slug: item.slug,
          description: item.description,
          category: item.category,
          accessLevel: locked ? "PREMIUM" : "FREE",
          locked,
          // Premium files never leave the server through this public API.
          fileUrl: locked ? null : item.fileUrl,
          fileName: locked ? null : item.fileName,
          mimeType: locked ? null : item.mimeType,
          fileSizeBytes: locked ? null : item.fileSizeBytes,
          departmentId: item.departmentId,
          courseId: item.courseId,
          academicLevelId: item.academicLevelId,
          semester: item.semester,
          createdAt: item.createdAt,
          publishedAt: item.publishedAt,
        };
      });

    return NextResponse.json({ success: true, resources }, { headers });
  } catch (error) {
    console.error("Public academic resources retrieval failed:", error);
    return NextResponse.json(
      { success: false, message: "Academic resources are temporarily unavailable." },
      { status: 503, headers }
    );
  }
}
