import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";

const headers = {
  "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
};

export async function GET() {
  try {
    const [departmentRows, courseRows, levelRows] = await Promise.all([
      db.orm.public.Department.all(),
      db.orm.public.Course.all(),
      db.orm.public.AcademicLevel.all(),
    ]);

    const departments = departmentRows
      .filter((item) => item.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map(({ id, name, code }) => ({ id, name, code }));

    const activeDepartmentIds = new Set(departments.map((item) => item.id));

    const courses = courseRows
      .filter((item) => item.isActive && activeDepartmentIds.has(item.departmentId))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code))
      .map(({ id, name, code, departmentId, creditUnits }) => ({
        id,
        name,
        code,
        departmentId,
        creditUnits,
      }));

    const levels = levelRows
      .filter((item) => item.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.level - b.level)
      .map(({ id, name, level }) => ({ id, name, level }));

    return NextResponse.json(
      { success: true, departments, courses, levels },
      { headers }
    );
  } catch (error) {
    console.error("Public academic filters retrieval failed:", error);
    return NextResponse.json(
      { success: false, message: "Academic filters are temporarily unavailable." },
      { status: 503, headers: { ...headers, "Cache-Control": "no-store" } }
    );
  }
}
