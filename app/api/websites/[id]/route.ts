import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getOwnedWebsite(id: number, ownerId: number) {
  return db.orm.public.Website
    .where({ id, ownerId })
    .first();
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

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const website = await getOwnedWebsite(id, user.id);

    if (!website) {
      return Response.json(
        { success: false, message: "Website not found." },
        { status: 404, headers }
      );
    }

    const pages = await db.orm.public.WebsitePage
      .where({ websiteId: website.id })
      .all();

    const pagesWithSections = await Promise.all(
      pages.map(async (page) => {
        const sections = await db.orm.public.WebsiteSection
          .where({ pageId: page.id })
          .all();

        return { ...page, sections };
      })
    );

    return Response.json(
      {
        success: true,
        website: {
          ...website,
          pages: pagesWithSections,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error("Get website error:", error);
    return Response.json(
      { success: false, message: "Unable to retrieve website." },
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

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const existing = await getOwnedWebsite(id, user.id);

    if (!existing) {
      return Response.json(
        { success: false, message: "Website not found." },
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
    const updates: {
      name?: string;
      description?: string | null;
      content?: string | null;
      status?: string;
    } = {};

    if (Object.prototype.hasOwnProperty.call(data, "name")) {
      if (typeof data.name !== "string") {
        return Response.json(
          { success: false, message: "Invalid website name." },
          { status: 400, headers }
        );
      }

      const name = data.name.trim();

      if (!name || name.length > 100) {
        return Response.json(
          { success: false, message: "Website name must be between 1 and 100 characters." },
          { status: 400, headers }
        );
      }

      updates.name = name;
    }

    if (Object.prototype.hasOwnProperty.call(data, "description")) {
      if (
        data.description !== null &&
        typeof data.description !== "string"
      ) {
        return Response.json(
          { success: false, message: "Invalid website description." },
          { status: 400, headers }
        );
      }

      const description =
        typeof data.description === "string"
          ? data.description.trim()
          : "";

      if (description.length > 1000) {
        return Response.json(
          { success: false, message: "Description must be 1,000 characters or fewer." },
          { status: 400, headers }
        );
      }

      updates.description = description || null;
    }

    if (Object.prototype.hasOwnProperty.call(data, "content")) {
      if (data.content !== null && typeof data.content !== "string") {
        return Response.json(
          { success: false, message: "Invalid website content." },
          { status: 400, headers }
        );
      }

      if (typeof data.content === "string" && data.content.length > 2000000) {
        return Response.json(
          { success: false, message: "Website content exceeds the 2 MB text limit. Your local draft is still available." },
          { status: 413, headers }
        );
      }

      updates.content = typeof data.content === "string" ? data.content : null;
    }

    if (Object.prototype.hasOwnProperty.call(data, "status")) {
      if (!["DRAFT", "ARCHIVED"].includes(String(data.status))) {
        return Response.json(
          { success: false, message: "Only DRAFT and ARCHIVED statuses are currently supported." },
          { status: 400, headers }
        );
      }

      updates.status = String(data.status);
    }

    if (Object.keys(updates).length === 0) {
      return Response.json(
        { success: false, message: "No valid changes were provided." },
        { status: 400, headers }
      );
    }

    const website = await db.orm.public.Website
      .where({ id, ownerId: user.id })
      .update(updates);

    if (!website) {
      return Response.json(
        { success: false, message: "Website could not be updated." },
        { status: 404, headers }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Website updated successfully.",
        website,
      },
      { headers }
    );
  } catch (error) {
    console.error("Update website error:", error);
    return Response.json(
      { success: false, message: "Unable to update website." },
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

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json(
        { success: false, message: "Invalid website ID." },
        { status: 400, headers }
      );
    }

    const existing = await getOwnedWebsite(id, user.id);

    if (!existing) {
      return Response.json(
        { success: false, message: "Website not found." },
        { status: 404, headers }
      );
    }

    const website = await db.orm.public.Website
      .where({ id, ownerId: user.id })
      .update({ status: "ARCHIVED" });

    return Response.json(
      {
        success: true,
        message: "Website archived. Its pages and sections have been preserved.",
        website,
      },
      { headers }
    );
  } catch (error) {
    console.error("Archive website error:", error);
    return Response.json(
      { success: false, message: "Unable to archive website." },
      { status: 500, headers }
    );
  }
}