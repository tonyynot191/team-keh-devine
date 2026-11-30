import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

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
    const [websites, users] = await Promise.all([
      db.orm.public.Website.all(),
      db.orm.public.User.all(),
    ]);

    const owners = new Map(
      users.map((account) => [
        account.id,
        {
          name: account.name,
          email: account.email,
        },
      ])
    );

    const results = websites
      .map((website) => ({
        id: website.id,
        name: website.name,
        slug: website.slug,
        description: website.description,
        status: website.status,
        ownerId: website.ownerId,
        owner: owners.get(website.ownerId) || null,
        createdAt: website.createdAt,
        updatedAt: website.updatedAt,
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

    return Response.json(
      { success: true, websites: results },
      { headers }
    );
  } catch (error) {
    console.error("Admin websites list error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve website projects." },
      { status: 500, headers }
    );
  }
}
