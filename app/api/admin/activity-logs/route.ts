import { getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

export async function GET(request: Request) {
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
    const params = new URL(request.url).searchParams;
    const search = (params.get("search") || "").trim().toLowerCase();
    const platform = params.get("platform") || "ALL";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const pageSize = Math.min(100, Math.max(10, Number(params.get("pageSize")) || 25));

    const [logs, accounts] = await Promise.all([
      db.orm.public.ActivityLog.all(),
      db.orm.public.User.all(),
    ]);

    const userMap = new Map(
      accounts.map((account) => [
        account.id,
        { name: account.name, email: account.email },
      ])
    );

    let results = logs.map((log) => {
      const account = log.userId ? userMap.get(log.userId) : undefined;

      return {
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        description: log.description,
        metadata: log.metadata,
        platform: log.platform,
        userId: log.userId,
        userName: account?.name || "System",
        userEmail: account?.email || "",
        createdAt: log.createdAt,
      };
    });

    if (platform === "WEB" || platform === "APP") {
      results = results.filter((log) => log.platform === platform);
    }

    if (search) {
      results = results.filter((log) =>
        [
          log.action,
          log.entityType,
          log.description,
          log.userName,
          log.userEmail,
          String(log.entityId ?? ""),
        ].some((value) => value.toLowerCase().includes(search))
      );
    }

    results.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;

    return Response.json(
      {
        success: true,
        logs: results.slice(start, start + pageSize),
        pagination: {
          page: safePage,
          pageSize,
          total,
          totalPages,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin activity logs error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve activity logs." },
      { status: 500, headers }
    );
  }
}
