
import "server-only";

export type NotificationEmailInput = {
  name?: string | null;
  title: string;
  message: string;
  link?: string | null;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getSafeAppUrl(): string | null {
  const configuredUrl = process.env.APP_URL?.trim();

  if (!configuredUrl) return null;

  try {
    const url = new URL(configuredUrl);

    const isLocalhost =
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(url.hostname);

    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.protocol !== "https:" &&
        !(isLocalhost && url.protocol === "http:"))
    ) {
      return null;
    }

    return url.origin + url.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function createNotificationEmail(
  input: NotificationEmailInput
) {
  const name = input.name?.trim() || "there";
  const title = input.title.trim();
  const message = input.message.trim();

  const safeName = escapeHtml(name);
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);

  const appUrl = getSafeAppUrl();

  const safeLink =
    appUrl &&
    input.link &&
    input.link.startsWith("/") &&
    !input.link.startsWith("//") &&
    !input.link.includes("\\") &&
    !/[\u0000-\u001F\u007F]/.test(input.link)
      ? `${appUrl}${input.link}`
      : null;

  const button = safeLink
    ? `
      <div style="margin-top:28px;">
        <a
          href="${escapeHtml(safeLink)}"
          style="
            display:inline-block;
            background:#1d4ed8;
            color:#ffffff;
            padding:12px 22px;
            border-radius:8px;
            text-decoration:none;
            font-weight:600;
          "
        >
          Open Team Keh &amp; Devine
        </a>
      </div>
    `
    : "";

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${safeTitle}</title>
      </head>

      <body style="
        margin:0;
        padding:30px 15px;
        background:#f1f5f9;
        font-family:Arial,Helvetica,sans-serif;
        color:#334155;
      ">
        <div style="
          max-width:600px;
          margin:0 auto;
          background:#ffffff;
          border-radius:12px;
          overflow:hidden;
        ">
          <div style="
            background:#172554;
            padding:25px 30px;
            color:#ffffff;
          ">
            <h1 style="margin:0;font-size:22px;">
              Team Keh &amp; Devine
            </h1>
            <p style="margin:7px 0 0;color:#dbeafe;font-size:13px;">
              Your campus community platform
            </p>
          </div>

          <div style="padding:30px;">
            <p style="font-size:15px;">
              Hello ${safeName},
            </p>

            <h2 style="
              color:#0f172a;
              font-size:21px;
              margin-top:24px;
            ">
              ${safeTitle}
            </h2>

            <p style="
              font-size:15px;
              line-height:1.8;
              white-space:pre-line;
            ">
              ${safeMessage}
            </p>

            ${button}

            <p style="
              margin-top:35px;
              font-size:13px;
              color:#64748b;
            ">
              Thank you for being part of Team Keh &amp; Devine.
            </p>
          </div>

          <div style="
            padding:18px 30px;
            background:#f8fafc;
            border-top:1px solid #e2e8f0;
            font-size:12px;
            color:#64748b;
            text-align:center;
          ">
            Team Keh &amp; Devine Platform
          </div>
        </div>
      </body>
    </html>
  `;

  const text = [
    `Hello ${name},`,
    "",
    title,
    "",
    message,
    "",
    safeLink ? `Open Team Keh & Devine: ${safeLink}` : "",
    "",
    "Thank you for being part of Team Keh & Devine.",
  ]
    .filter(Boolean)
    .join("\n");

  return { html, text };
}
