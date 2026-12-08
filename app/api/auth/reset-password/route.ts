import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "@/src/prisma/db";
import { getSecuritySettings } from "@/lib/auth/security-settings";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!token || token.length > 200 || !password) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired reset link." },
        { status: 400 }
      );
    }

    const settings = await getSecuritySettings();

    if (
      password.length < settings.minimumPasswordLength ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Password must be at least ${settings.minimumPasswordLength} characters and no more than 72 bytes.`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const tokenHash = hashToken(token);

    const resetRecord = await db.orm.public.PasswordResetToken
      .where({ tokenHash })
      .where((item) => item.usedAt.isNull())
      .where((item) => item.expiresAt.gt(now))
      .first();

    if (!resetRecord) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired reset link." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Claim the token only if it is still unused and has not expired.
    const claimed = await db.orm.public.PasswordResetToken
      .where({ id: resetRecord.id })
      .where((item) => item.usedAt.isNull())
      .where((item) => item.expiresAt.gt(now))
      .update({ usedAt: now });

    if (!claimed) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired reset link." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const passwordUpdated = await db.orm.public.User
      .where({ id: resetRecord.userId })
      .update({
        passwordHash,
        updatedAt: now,
      });

    if (!passwordUpdated) {
      console.error("Password reset failed: user record was not updated.");

      return NextResponse.json(
        { success: false, message: "Unable to reset your password right now." },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Revoke all existing sessions after a successful password reset.
    await db.orm.public.UserSession
      .where({ userId: resetRecord.userId })
      .where((item) => item.revokedAt.isNull())
      .update({ revokedAt: now });

    // Invalidate any other outstanding reset links for this account.
    await db.orm.public.PasswordResetToken
      .where({ userId: resetRecord.userId })
      .where((item) => item.usedAt.isNull())
      .update({ usedAt: now });

    return NextResponse.json(
      {
        success: true,
        message: "Your password has been reset. Please sign in again.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Reset password error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to reset your password right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
