import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
import { notifyActiveUsers } from "@/lib/notifications";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please log in first." },
      { status: 401, headers }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: 403, headers }
    );
  }

  try {
    const announcements = await db.orm.public.Announcement.all();

    announcements.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return Response.json(
      { success: true, announcements },
      { headers }
    );
  } catch (error) {
    console.error("Admin announcements error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve announcements." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Please log in first." },
      { status: 401, headers }
    );
  }

  if (user.role !== "ADMIN") {
    return Response.json(
      { success: false, message: "Administrator access required." },
      { status: 403, headers }
    );
  }

  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid announcement details." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;

    const title = typeof data.title === "string" ? data.title.trim() : "";
    const summary = typeof data.summary === "string" ? data.summary.trim() : "";
    const content = typeof data.content === "string" ? data.content.trim() : "";
    const category = typeof data.category === "string" ? data.category.trim() : "";
    const status = data.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

    if (
      !title || title.length > 200 ||
      !summary || summary.length > 500 ||
      !content || content.length > 50000 ||
      !category || category.length > 100
    ) {
      return Response.json(
        { success: false, message: "Check the required fields and their maximum lengths." },
        { status: 400, headers }
      );
    }

    const announcement = await db.orm.public.Announcement.create({
      title,
      summary,
      content,
      category,
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      updatedAt: new Date(),
    });
        if (status === "PUBLISHED") {
      try {
        await notifyActiveUsers({
          excludeUserId: user.id,
          title,
          message: summary,
          link: "/announcements",
        });
      } catch (notificationError) {
        console.error(
          "Announcement notification error:",
          notificationError
        );
      }
    }

    return Response.json(
      {
        success: true,
        message: "Announcement created successfully.",
        announcement,
      },
      { status: 201, headers }
    );
  } catch (error) {
    console.error("Create announcement error:", error);

    return Response.json(
      { success: false, message: "Unable to create announcement." },
      { status: 500, headers }
    );
  }
}