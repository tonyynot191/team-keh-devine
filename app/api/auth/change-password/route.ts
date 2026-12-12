import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/src/prisma/db";
import { getAuthenticatedUser, getAuthenticatedAppUser } from "@/lib/auth/permissions";
import { getSecuritySettings } from "@/lib/auth/security-settings";

const headers = {
  "Cache-Control": "no-store",
};

export async function POST(request: NextRequest) {
  try {
    const isAppRequest = request.headers.get("x-team-keh-client") === "app";
    const user = isAppRequest
      ? await getAuthenticatedAppUser()
      : await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please sign in to continue." },
        { status: 401, headers }
      );
    }

    const body = await request.json();

    const currentPassword =
      typeof body.currentPassword === "string"
        ? body.currentPassword
        : "";

    const newPassword =
      typeof body.newPassword === "string"
        ? body.newPassword
        : "";

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, message: "Complete all password fields." },
        { status: 400, headers }
      );
    }

    const settings = await getSecuritySettings();

    if (
      newPassword.length < settings.minimumPasswordLength ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Your new password must be at least ${settings.minimumPasswordLength} characters and no more than 72 bytes.`,
        },
        { status: 400, headers }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: "Your new password must be different from your current password.",
        },
        { status: 400, headers }
      );
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        { success: false, message: "Your current password is incorrect." },
        { status: 400, headers }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const updated = await db.orm.public.User
      .where({ id: user.id })
      .update({
        passwordHash,
        updatedAt: new Date(),
      });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Your password could not be changed." },
        { status: 500, headers }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Your password has been changed successfully.",
      },
      { headers }
    );
  } catch (error) {
    console.error("Change password error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to change your password right now." },
      { status: 500, headers }
    );
  }
}
