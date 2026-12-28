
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
    const levels = await db.orm.public.AcademicLevel.all();

    levels.sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.level - b.level
    );

    return Response.json(
      { success: true, levels },
      { headers }
    );
  } catch (error) {
    console.error("Academic levels retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve academic levels." },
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
        { success: false, message: "Invalid academic level details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;

    const name = typeof data.name === "string" ? data.name.trim() : "";
    const level = data.level;
    const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;

    if (
      !name ||
      name.length > 100 ||
      typeof level !== "number" ||
      !Number.isSafeInteger(level) ||
      level < 1 ||
      level > 10000 ||
      typeof sortOrder !== "number" ||
      !Number.isSafeInteger(sortOrder) ||
      sortOrder < 0
    ) {
      return Response.json(
        { success: false, message: "Check the level name, level number and sort order." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.AcademicLevel
      .where({ level })
      .first();

    if (existing) {
      return Response.json(
        { success: false, message: "This academic level already exists." },
        { status: 409, headers }
      );
    }

    const academicLevel = await db.orm.public.AcademicLevel.create({
      name,
      level,
      sortOrder,
      isActive: true,
    });

    return Response.json(
      {
        success: true,
        message: "Academic level created successfully.",
        academicLevel,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create academic level error:", error);

    return Response.json(
      { success: false, message: "Unable to create academic level." },
      { status: 500, headers }
    );
  }
}
