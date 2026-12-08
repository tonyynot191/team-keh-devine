import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/src/prisma/db";
import { sendEmail } from "@/lib/email/resend";

const RESPONSE_MESSAGE =
  "If an account exists with that email address, password reset instructions will be sent.";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || email.length > 254) {
      return NextResponse.json(
        { success: true, message: RESPONSE_MESSAGE },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const user = await db.orm.public.User.where({ email }).first();

    // Always return the same response, whether the account exists or not.
    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: true, message: RESPONSE_MESSAGE },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);

    await db.orm.public.PasswordResetToken.create({
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt,
    });

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.APP_URL ||
      request.nextUrl.origin
    ).replace(/\/+$/, "");

    const resetUrl =
      `${baseUrl}/app/reset-password?token=${encodeURIComponent(token)}`;

    const emailResult = await sendEmail({
      to: user.email,
      subject: "Reset your Team Keh & Devine password",
      text: [
        "We received a request to reset your password.",
        "",
        `Use this link within 30 minutes: ${resetUrl}`,
        "",
        "If you did not request this, you can ignore this email.",
      ].join("\n"),
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#172554">
          <h2>Password reset</h2>
          <p>We received a request to reset your Team Keh &amp; Devine password.</p>
          <p>
            <a href="${resetUrl}"
              style="display:inline-block;background:#172554;color:#fff;padding:12px 20px;text-decoration:none;border-radius:8px">
              Reset Password
            </a>
          </p>
          <p>This link expires in 30 minutes and can only be used once.</p>
          <p>If you did not request this, you can ignore this email.</p>
        </div>
      `,
    });

    if (!emailResult.success) {
      console.error("Password reset email could not be sent:", emailResult.reason);
    }

    return NextResponse.json(
      { success: true, message: RESPONSE_MESSAGE },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Forgot password error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to process your request right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
