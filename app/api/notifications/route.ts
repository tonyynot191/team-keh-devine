
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { Client } from "pg";

const headers = {
  "Cache-Control": "no-store, private",
};

const PAGE_SIZE = 20;

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers });
}

export async function GET(request: Request) {
  const isAppRequest = request.headers.get("x-team-keh-client") === "app";
  const user = isAppRequest
    ? await getAuthenticatedAppUser()
    : await getAuthenticatedUser();

  if (!user) {
    return json(
      {
        success: false,
        message: "Please sign in to view your notifications.",
      },
      401
    );
  }

  let client: Client | null = null;

  try {
    const url = new URL(request.url);
    const before = url.searchParams.get("before");
    const beforeIdValue = url.searchParams.get("beforeId");

    let cursorDate: Date | null = null;
    let cursorId: number | null = null;

    if (before !== null || beforeIdValue !== null) {
      cursorDate = before ? new Date(before) : null;
      cursorId = Number(beforeIdValue);

      if (
        !cursorDate ||
        !Number.isFinite(cursorDate.getTime()) ||
        !Number.isSafeInteger(cursorId) ||
        cursorId! < 1
      ) {
        return json(
          {
            success: false,
            message: "Invalid notification pagination cursor.",
          },
          400
        );
      }
    }

    client = new Client({
      connectionString: process.env.DATABASE_URL,
    });

    await client.connect();

    const notificationsQuery = cursorDate
      ? client.query(
          `SELECT
             "id",
             "title",
             "message",
             "type",
             "link",
             "isRead",
             "createdAt"
           FROM "Notification"
           WHERE "userId" = $1
             AND "isVisibleInApp" = TRUE
             AND ("createdAt", "id") < ($2::timestamptz, $3::integer)
           ORDER BY "createdAt" DESC, "id" DESC
           LIMIT $4`,
          [user.id, cursorDate.toISOString(), cursorId, PAGE_SIZE + 1]
        )
      : client.query(
          `SELECT
             "id",
             "title",
             "message",
             "type",
             "link",
             "isRead",
             "createdAt"
           FROM "Notification"
           WHERE "userId" = $1
             AND "isVisibleInApp" = TRUE
           ORDER BY "createdAt" DESC, "id" DESC
           LIMIT $2`,
          [user.id, PAGE_SIZE + 1]
        );

    const [notificationResult, unreadResult] = await Promise.all([
      notificationsQuery,
      client.query(
        `SELECT COUNT(*)::integer AS "unreadCount"
         FROM "Notification"
         WHERE "userId" = $1
           AND "isVisibleInApp" = TRUE
           AND "isRead" = FALSE`,
        [user.id]
      ),
    ]);

    const hasMore = notificationResult.rows.length > PAGE_SIZE;
    const rows = notificationResult.rows.slice(0, PAGE_SIZE);

    const notifications = rows.map((notification) => {
      const link =
        typeof notification.link === "string" &&
        notification.link.startsWith("/") &&
        !notification.link.startsWith("//") &&
        !notification.link.includes("\\")
          ? notification.link
          : null;

      return {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        link,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      };
    });

    const lastNotification = rows[rows.length - 1];

    return json({
      success: true,
      notifications,
      unreadCount: unreadResult.rows[0].unreadCount,
      hasMore,
      nextCursor:
        hasMore && lastNotification
          ? {
              before: new Date(lastNotification.createdAt).toISOString(),
              beforeId: lastNotification.id,
            }
          : null,
    });
  } catch (error) {
    console.error("Notifications retrieval error:", error);

    return json(
      {
        success: false,
        message: "Unable to retrieve notifications.",
      },
      500
    );
  } finally {
    if (client) {
      await client.end().catch((error) => {
        console.error("Notification database connection close error:", error);
      });
    }
  }
}
