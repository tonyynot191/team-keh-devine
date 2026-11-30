from pathlib import Path

content = '''import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Administrator access required." },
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
    const users = await db.orm.public.User.all();

    const safeUsers = users
      .map((account) => ({
        id: account.id,
        name: account.name,
        email: account.email,
        username: account.username,
        role: account.role,
        isActive: account.isActive,
        createdAt: account.createdAt,
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

    return Response.json(
      { success: true, users: safeUsers },
      { headers }
    );
  } catch (error) {
    console.error("Admin users list error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve users." },
      { status: 500, headers }
    );
  }
}
'''

path = Path("app/api/admin/users/route.ts")
path.write_text(content, encoding="utf-8")
print("Updated Admin Users GET route.")
