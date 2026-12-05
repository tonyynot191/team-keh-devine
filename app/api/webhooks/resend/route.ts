
import { Client } from "pg";
import { Resend } from "resend";

const responseHeaders = {
  "Cache-Control": "no-store, private",
};

type DeliveryStatus =
  | "ACCEPTED"
  | "DELIVERED"
  | "BOUNCED"
  | "FAILED"
  | "COMPLAINED"
  | "SUPPRESSED"
  | "DELAYED";

function parseEventDate(value: string): Date | null {
  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function updateEmailDelivery(
  messageId: string,
  status: DeliveryStatus,
  eventDate: Date,
  error: string | null = null
): Promise<number> {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();

    const result = await client.query(
      `
        UPDATE "NotificationDelivery"
        SET
          "status" = $1,

          "deliveredAt" = CASE
            WHEN $1 = 'DELIVERED' THEN $2
            WHEN $1 IN ('BOUNCED', 'FAILED', 'COMPLAINED', 'SUPPRESSED')
              THEN NULL
            ELSE "deliveredAt"
          END,

          "failedAt" = CASE
            WHEN $1 IN ('BOUNCED', 'FAILED', 'COMPLAINED', 'SUPPRESSED')
              THEN $2
            WHEN $1 = 'DELIVERED' THEN NULL
            ELSE "failedAt"
          END,

          "error" = $3,
          "providerEventAt" = $2,
          "updatedAt" = NOW()

        WHERE
          "provider" = 'RESEND'
          AND "providerMessageId" = $4

          AND (
            "providerEventAt" IS NULL
            OR "providerEventAt" < $2
          )

          AND (
            "status" NOT IN (
              'DELIVERED',
              'BOUNCED',
              'FAILED',
              'COMPLAINED',
              'SUPPRESSED'
            )
            OR $1 IN (
              'DELIVERED',
              'BOUNCED',
              'FAILED',
              'COMPLAINED',
              'SUPPRESSED'
            )
          )
      `,
      [status, eventDate, error, messageId]
    );

    return result.rowCount ?? 0;
  } finally {
    await client.end();
  }
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim();

if (!apiKey || !webhookSecret) {
  return Response.json(
    {
      success: false,
      message: "Resend webhook is not configured.",
    },
    {
      status: 503,
      headers: responseHeaders,
    }
  );
}

const resend = new Resend(apiKey);

  if (!webhookSecret) {
    console.error("Resend webhook signing secret is not configured.");

    return Response.json(
      { success: false, message: "Webhook is not configured." },
      { status: 503, headers: responseHeaders }
    );
  }

  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signature = request.headers.get("svix-signature");

  if (!id || !timestamp || !signature) {
    return Response.json(
      { success: false, message: "Missing webhook signature headers." },
      { status: 400, headers: responseHeaders }
    );
  }

  const contentLength = Number(
    request.headers.get("content-length") ?? 0
  );

  if (contentLength > 1024 * 1024) {
    return Response.json(
      { success: false, message: "Webhook payload is too large." },
      { status: 413, headers: responseHeaders }
    );
  }

  let event;

  try {
    const payload = await request.text();

    if (Buffer.byteLength(payload, "utf8") > 1024 * 1024) {
      return Response.json(
        { success: false, message: "Webhook payload is too large." },
        { status: 413, headers: responseHeaders }
      );
    }

    event = resend.webhooks.verify({
      payload,
      headers: {
        id,
        timestamp,
        signature,
      },
      webhookSecret,
    });
  } catch {
    console.warn("Resend webhook signature verification failed.");

    return Response.json(
      { success: false, message: "Invalid webhook signature." },
      { status: 400, headers: responseHeaders }
    );
  }

  try {
    const eventDate = parseEventDate(event.created_at);

    if (!eventDate) {
      return Response.json(
        { success: false, message: "Invalid event timestamp." },
        { status: 400, headers: responseHeaders }
      );
    }

    switch (event.type) {
      case "email.delivered": {
        await updateEmailDelivery(
          event.data.email_id,
          "DELIVERED",
          eventDate
        );
        break;
      }

      case "email.bounced": {
        await updateEmailDelivery(
          event.data.email_id,
          "BOUNCED",
          eventDate,
          event.data.bounce.message.slice(0, 1000)
        );
        break;
      }

      case "email.failed": {
        await updateEmailDelivery(
          event.data.email_id,
          "FAILED",
          eventDate,
          event.data.failed.reason.slice(0, 1000)
        );
        break;
      }

      case "email.complained": {
        await updateEmailDelivery(
          event.data.email_id,
          "COMPLAINED",
          eventDate,
          "The recipient reported this email as spam."
        );
        break;
      }

      case "email.suppressed": {
        await updateEmailDelivery(
          event.data.email_id,
          "SUPPRESSED",
          eventDate,
          event.data.suppressed.message.slice(0, 1000)
        );
        break;
      }

      case "email.delivery_delayed": {
        await updateEmailDelivery(
          event.data.email_id,
          "DELAYED",
          eventDate,
          "The email provider reports delayed delivery."
        );
        break;
      }

      case "email.sent": {
        await updateEmailDelivery(
          event.data.email_id,
          "ACCEPTED",
          eventDate
        );
        break;
      }

      default: {
        // Other Resend events do not change notification delivery status.
        break;
      }
    }

    return Response.json(
      { success: true, received: true },
      { headers: responseHeaders }
    );
  } catch (error) {
    console.error("Unable to process Resend webhook:", error);

    return Response.json(
      { success: false, message: "Unable to process webhook event." },
      { status: 500, headers: responseHeaders }
    );
  }
}
