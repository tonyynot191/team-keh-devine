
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
        { success: false, message: "Invalid course ID." },
        { status: 400, headers }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid course details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowed = [
      "name",
      "code",
      "description",
      "creditUnits",
      "departmentId",
      "isActive",
      "sortOrder",
    ];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowed.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Invalid update fields." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Course.where({ id }).first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Course not found." },
        { status: 404, headers }
      );
    }

    const updates: {
      name?: string;
      code?: string;
      description?: string | null;
      creditUnits?: number;
      departmentId?: number;
      isActive?: boolean;
      sortOrder?: number;
    } = {};

    if ("name" in data) {
      if (
        typeof data.name !== "string" ||
        !data.name.trim() ||
        data.name.trim().length > 150
      ) {
        return Response.json(
          { success: false, message: "Course name is invalid." },
          { status: 400, headers }
        );
      }

      updates.name = data.name.trim();
    }

    if ("code" in data) {
      if (typeof data.code !== "string") {
        return Response.json(
          { success: false, message: "Course code must be text." },
          { status: 400, headers }
        );
      }

      const code = data.code.trim().toUpperCase();

      if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
        return Response.json(
          { success: false, message: "Course code is invalid." },
          { status: 400, headers }
        );
      }

      const duplicate = await db.orm.public.Course
        .where({ code })
        .first();

      if (duplicate && duplicate.id !== id) {
        return Response.json(
          { success: false, message: "This course code is already in use." },
          { status: 409, headers }
        );
      }

      updates.code = code;
    }

    if ("description" in data) {
      if (
        data.description !== null &&
        typeof data.description !== "string"
      ) {
        return Response.json(
          { success: false, message: "Description must be text." },
          { status: 400, headers }
        );
      }

      const description =
        typeof data.description === "string"
          ? data.description.trim()
          : "";

      if (description.length > 1000) {
        return Response.json(
          { success: false, message: "Description is too long." },
          { status: 400, headers }
        );
      }

      updates.description = description || null;
    }

    if ("creditUnits" in data) {
      if (
        typeof data.creditUnits !== "number" ||
        !Number.isSafeInteger(data.creditUnits) ||
        data.creditUnits < 0 ||
        data.creditUnits > 100
      ) {
        return Response.json(
          { success: false, message: "Credit units are invalid." },
          { status: 400, headers }
        );
      }

      updates.creditUnits = data.creditUnits;
    }

    if ("departmentId" in data) {
      if (
        typeof data.departmentId !== "number" ||
        !Number.isSafeInteger(data.departmentId) ||
        data.departmentId < 1
      ) {
        return Response.json(
          { success: false, message: "Department selection is invalid." },
          { status: 400, headers }
        );
      }

      const department = await db.orm.public.Department
        .where({ id: data.departmentId })
        .first();

      if (!department) {
        return Response.json(
          { success: false, message: "Selected department does not exist." },
          { status: 400, headers }
        );
      }

      updates.departmentId = data.departmentId;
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

    await db.orm.public.Course.where({ id }).update(updates);

    const course = await db.orm.public.Course.where({ id }).first();

    return Response.json(
      { success: true, message: "Course updated.", course },
      { headers }
    );
  } catch (error) {
    console.error("Update course error:", error);

    return Response.json(
      { success: false, message: "Unable to update course." },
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
        { success: false, message: "Invalid course ID." },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Course.where({ id }).first();

    if (!existing) {
      return Response.json(
        { success: false, message: "Course not found." },
        { status: 404, headers }
      );
    }

    await db.orm.public.Course.where({ id }).delete();

    return Response.json(
      { success: true, message: "Course deleted." },
      { headers }
    );
  } catch (error) {
    console.error("Delete course error:", error);

    return Response.json(
      { success: false, message: "Unable to delete course." },
      { status: 500, headers }
    );
  }
}
