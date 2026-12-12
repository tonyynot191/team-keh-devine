
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { notifyAdministrators } from "@/lib/notifications";
import { isWebsiteStudioEnabled } from "@/lib/website-studio/availability";

const headers = { "Cache-Control": "no-store, private" };

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export async function GET() {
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
    const websites = await db.orm.public.Website
      .where({ ownerId: user.id })
      .all();

    return Response.json(
      { success: true, websites },
      { headers }
    );
  } catch (error) {
    console.error("List websites error:", error);

    return Response.json(
      { success: false, message: "Unable to load websites." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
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
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const description =
      typeof data.description === "string"
        ? data.description.trim()
        : "";

    if (!name || name.length > 100) {
      return Response.json(
        {
          success: false,
          message: "Website name is required and must be 100 characters or fewer.",
        },
        { status: 400, headers }
      );
    }

    if (description.length > 1000) {
      return Response.json(
        {
          success: false,
          message: "Description must be 1,000 characters or fewer.",
        },
        { status: 400, headers }
      );
    }

    const slug = slugify(name);

    if (!slug) {
      return Response.json(
        {
          success: false,
          message: "Please choose a name containing letters or numbers.",
        },
        { status: 400, headers }
      );
    }

    const existing = await db.orm.public.Website
      .where({ slug })
      .first();

    if (existing) {
      return Response.json(
        {
          success: false,
          message: "That website name is already in use. Please choose another name.",
        },
        { status: 409, headers }
      );
    }

    const website = await db.orm.public.Website.create({
      name,
      slug,
      description: description || null,
      status: "DRAFT",
      ownerId: user.id,
      updatedAt: new Date(),
    });

    // Notify active administrators about the newly created website project.
    try {
      await notifyAdministrators({
        excludeUserId: user.id,
        title: "New Website Project",
        message: `${user.name} has created a new website project: "${website.name}".`,
        type: "ADMIN",
      });
    } catch (notificationError) {
      console.error(
        "New website project notification error:",
        notificationError
      );
    }

    return Response.json(
      {
        success: true,
        message: "Website created successfully.",
        website,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create website error:", error);

    return Response.json(
      { success: false, message: "Unable to create website." },
      { status: 500, headers }
    );
  }
}

