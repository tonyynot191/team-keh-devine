import { db } from "@/src/prisma/db";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { success: false, message: "Not found." },
      { status: 404 }
    );
  }

  try {
    await db.orm.public.User.limit(1).all();

    return Response.json({
      success: true,
      message: "Team Keh & Devine database connected successfully.",
      database: "PostgreSQL",
    });
  } catch {
    return Response.json(
      {
        success: false,
        message: "Database connection failed.",
      },
      { status: 500 }
    );
  }
}