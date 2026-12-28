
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
    const departments = await db.orm.public.Department.all();

    departments.sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name)
    );

    return Response.json(
      { success: true, departments },
      { headers }
    );
  } catch (error) {
    console.error("Academic departments retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve departments." },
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
        { success: false, message: "Invalid department details." },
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

    const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;

    if (
      !name ||
      name.length > 150 ||
      !/^[A-Z0-9_-]{2,20}$/.test(code) ||
      description.length > 1000 ||
      typeof sortOrder !== "number" ||
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0
    ) {
      return Response.json(
        { success: false, message: "Check the department name, code, description and sort order." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Department
      .where({ code })
      .first();

    if (existing) {
      return Response.json(
        { success: false, message: "A department with this code already exists." },
        { status: 409, headers }
      );
    }

    const department = await db.orm.public.Department.create({
      name,
      code,
      description: description || null,
      sortOrder,
      isActive: true,
    });

    return Response.json(
      {
        success: true,
        message: "Department created successfully.",
        department,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create department error:", error);

    return Response.json(
      { success: false, message: "Unable to create department." },
      { status: 500, headers }
    );
  }
}
