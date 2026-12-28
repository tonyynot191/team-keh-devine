
import { getAuthenticatedAppUser, getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

async function authorizeAdmin() {
  const user = (await getAuthenticatedAppUser()) ?? (await getAuthenticatedUser());

  if (!user) {
    return { authorized: false as const, status: 401 };
  }

  if (user.role !== "ADMIN") {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const };
}

export async function GET() {
  const access = await authorizeAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const courses = await db.orm.public.Course.all();

    courses.sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name)
    );

    return Response.json(
      { success: true, courses },
      { headers }
    );
  } catch (error) {
    console.error("Academic courses retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve courses." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
  const access = await authorizeAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid course details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;

    const name = typeof data.name === "string" ? data.name.trim() : "";
    const code = typeof data.code === "string"
      ? data.code.trim().toUpperCase()
      : "";
    const description = typeof data.description === "string"
      ? data.description.trim()
      : "";

    const creditUnits = data.creditUnits === undefined
      ? 0
      : data.creditUnits;

    const sortOrder = data.sortOrder === undefined
      ? 0
      : data.sortOrder;

    const departmentId = data.departmentId;

    if (
      !name ||
      name.length > 150 ||
      !/^[A-Z0-9_-]{2,20}$/.test(code) ||
      description.length > 1000 ||
      typeof creditUnits !== "number" ||
      !Number.isSafeInteger(creditUnits) ||
      creditUnits < 0 ||
      creditUnits > 100 ||
      typeof sortOrder !== "number" ||
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0 ||
      typeof departmentId !== "number" ||
      !Number.isSafeInteger(departmentId) ||
      departmentId < 1
    ) {
      return Response.json(
        { success: false, message: "Check the course details and try again." },
        { status: 400, headers }
      );
    }

    const department = await db.orm.public.Department
      .where({ id: departmentId })
      .first();

    if (!department) {
      return Response.json(
        { success: false, message: "Selected department does not exist." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Course
      .where({ code })
      .first();

    if (existing) {
      return Response.json(
        { success: false, message: "A course with this code already exists." },
        { status: 409, headers }
      );
    }

    const course = await db.orm.public.Course.create({
      name,
      code,
      description: description || null,
      creditUnits,
      departmentId,
      sortOrder,
      isActive: true,
    });

    return Response.json(
      {
        success: true,
        message: "Course created successfully.",
        course,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create course error:", error);

    return Response.json(
      { success: false, message: "Unable to create course." },
      { status: 500, headers }
    );
  }
}
