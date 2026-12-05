import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const listings = await db.orm.public.Accommodation.all();

    const published = listings
      .filter((listing) => listing.status === "PUBLISHED")
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

    return Response.json(
      { success: true, accommodations: published },
      { headers }
    );
  } catch (error) {
    console.error("Public accommodation retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve accommodation listings." },
      { status: 500, headers }
    );
  }
}