
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function authorizeAdmin() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return { authorized: false as const, status: 401 };
  }

  if (user.role !== "ADMIN") {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const };
}

export async function PATCH(request: Request, context: RouteContext) {
  const access = await authorizeAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid academic level ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid academic level details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowed = ["name", "level", "isActive", "sortOrder"];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowed.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Invalid update fields." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.AcademicLevel
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Academic level not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      name?: string;
      level?: number;
      isActive?: boolean;
      sortOrder?: number;
    } = {};

    if ("name" in data) {
      if (
        typeof data.name !== "string" ||
        !data.name.trim() ||
        data.name.trim().length > 100
      ) {
        return Response.json(
          { success: false, message: "Academic level name is invalid." },
          { status: 400, headers }
        );
      }

      updates.name = data.name.trim();
    }

    if ("level" in data) {
      if (
        typeof data.level !== "number" ||
        !Number.isSafeInteger(data.level) ||
        data.level < 1 ||
        data.level > 10000
      ) {
        return Response.json(
          { success: false, message: "Academic level number is invalid." },
          { status: 400, headers }
        );
      }

      const duplicate = await db.orm.public.AcademicLevel
        .where({ level: data.level })
        .first();

      if (duplicate && duplicate.id !== id) {
        return Response.json(
          { success: false, message: "This academic level number is already in use." },
          { status: 409, headers }
        );
      }

      updates.level = data.level;
    }

    if ("isActive" in data) {
      if (typeof data.isActive !== "boolean") {
        return Response.json(
          { success: false, message: "isActive must be a boolean." },
          { status: 400, headers }
        );
      }

      updates.isActive = data.isActive;
    }

    if ("sortOrder" in data) {
      if (
        typeof data.sortOrder !== "number" ||
        !Number.isSafeInteger(data.sortOrder) ||
        data.sortOrder < 0
      ) {
        return Response.json(
          { success: false, message: "Sort order is invalid." },
          { status: 400, headers }
        );
      }

      updates.sortOrder = data.sortOrder;
    }

    await db.orm.public.AcademicLevel.where({ id }).update(updates);

    const academicLevel = await db.orm.public.AcademicLevel
      .where({ id })
      .first();

    return Response.json(
      {
        success: true,
        message: "Academic level updated.",
        academicLevel,
      },
      { headers }
    );
  } catch (error) {
    console.error("Update academic level error:", error);

    return Response.json(
      { success: false, message: "Unable to update academic level." },
      { status: 500, headers }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const access = await authorizeAdmin();

  if (!access.authorized) {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: access.status, headers }
    );
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid academic level ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.AcademicLevel
      .where({ id })
      .first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Academic level not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.AcademicLevel.where({ id }).delete();

    return Response.json(
      { success: true, message: "Academic level deleted." },
      { headers }
    );
  } catch (error) {
    console.error("Delete academic level error:", error);

    return Response.json(
      { success: false, message: "Unable to delete academic level." },
      { status: 500, headers }
    );
  }
}
