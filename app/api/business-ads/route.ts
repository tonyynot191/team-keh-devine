import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const ads = await db.orm.public.BusinessAd.all();
    const now = new Date();

    const activeAds = ads
      .filter((ad) => {
        if (ad.status !== "PUBLISHED") return false;

        if (ad.startsAt && new Date(ad.startsAt) > now) return false;
        if (ad.endsAt && new Date(ad.endsAt) < now) return false;

        return true;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return Response.json(
      { success: true, ads: activeAds },
      { headers }
    );
  } catch (error) {
    console.error("Business ads retrieval error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve business advertisements." },
      { status: 500, headers }
    );
  }
}