import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { isWebsiteStudioEnabled } from "@/lib/website-studio/availability";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getOwnedWebsite(id: number, ownerId: number) {
  const website = await db.orm.public.Website
    .where({ id })
    .first();

  if (!website || website.ownerId !== ownerId) {
    return null;
  }

  return website;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return Response.json(
        { success: false, message: "Please log in first." },
        { status: 401, headers }
      );
    }

    if (!(await isWebsiteStudioEnabled())) {
      return Response.json(
        { success: false, message: "Website Studio is temporarily unavailable." },
        { status: 503, headers }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const website = await getOwnedWebsite(id, user.id);

    if (!website) {
      return Response.json(
        { success: false, message: "Website project not found." },
        { status: 404, headers }
      );
    }

    return Response.json({ success: true, website }, { headers });
  } catch (error) {
    console.error("Get website project error:", error);

    return Response.json(
      { success: false, message: "Unable to load website project." },
      { status: 500, headers }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return Response.json(
        { success: false, message: "Please log in first." },
        { status: 401, headers }
      );
    }

    if (!(await isWebsiteStudioEnabled())) {
      return Response.json(
        { success: false, message: "Website Studio is temporarily unavailable." },
        { status: 503, headers }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const existing = await getOwnedWebsite(id, user.id);

    if (!existing) {
      return Response.json(
        { success: false, message: "Website project not found." },
        { status: 404, headers }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { success: false, message: "Invalid request body." },
        { status: 400, headers }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid website details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowedKeys = ["name", "description", "content"];

    if (
      Object.keys(data).length === 0 ||
      Object.keys(data).some((key) => !allowedKeys.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Only name, description and content can be updated." },
        { status: 400, headers }
      );
    }

    const updates: {
      name?: string;
      description?: string | null;
      content?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if ("name" in data) {
      if (typeof data.name !== "string") {
        return Response.json(
          { success: false, message: "Website name must be text." },
          { status: 400, headers }
        );
      }

      const name = data.name.trim();

      if (!name || name.length > 100) {
        return Response.json(
          { success: false, message: "Website name is required and must be 100 characters or fewer." },
          { status: 400, headers }
        );
      }

      updates.name = name;
    }

    if ("description" in data) {
      if (data.description !== null && typeof data.description !== "string") {
        return Response.json(
          { success: false, message: "Description must be text or null." },
          { status: 400, headers }
        );
      }

      const description =
        typeof data.description === "string"
          ? data.description.trim()
          : null;

      if (description && description.length > 1000) {
        return Response.json(
          { success: false, message: "Description must be 1,000 characters or fewer." },
          { status: 400, headers }
        );
      }

      updates.description = description || null;
    }

    if ("content" in data) {
      if (data.content !== null && typeof data.content !== "string") {
        return Response.json(
          { success: false, message: "Website content must be text or null." },
          { status: 400, headers }
        );
      }

      if (typeof data.content === "string" && data.content.length > 5000000) {
        return Response.json(
          { success: false, message: "Website content is too large to save." },
          { status: 400, headers }
        );
      }

      updates.content = data.content as string | null;
    }

    await db.orm.public.Website
      .where({ id })
      .update(updates);

    const updated = await getOwnedWebsite(id, user.id);

    if (!updated) {
      return Response.json(
        { success: false, message: "Website project could not be found after updating." },
        { status: 404, headers }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Website project saved successfully.",
        website: updated,
      },
      { headers }
    );
  } catch (error) {
    console.error("Update website project error:", error);

    return Response.json(
      { success: false, message: "Unable to update website project." },
      { status: 500, headers }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return Response.json(
        { success: false, message: "Please log in first." },
        { status: 401, headers }
      );
    }

    if (!(await isWebsiteStudioEnabled())) {
      return Response.json(
        { success: false, message: "Website Studio is temporarily unavailable." },
        { status: 503, headers }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id < 1) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const existing = await getOwnedWebsite(id, user.id);

    if (!existing) {
      return Response.json(
        { success: false, message: "Website project not found." },
        { status: 404, headers }
      );
    }

    // Archive only. The website record and saved content remain in PostgreSQL.
    await db.orm.public.Website
      .where({ id })
      .update({
        status: "ARCHIVED",
        updatedAt: new Date(),
      });

    return Response.json(
      {
        success: true,
        message: "Website project archived. Its saved data has been preserved.",
      },
      { headers }
    );
  } catch (error) {
    console.error("Archive website project error:", error);

    return Response.json(
      { success: false, message: "Unable to archive website project." },
      { status: 500, headers }
    );
  }
}
