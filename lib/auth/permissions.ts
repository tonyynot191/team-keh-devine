
import { db } from "@/src/prisma/db";
import { verifySession } from "@/lib/auth/session";

export type UserRole =
  | "STUDENT"
  | "WEBSITE_OWNER"
  | "ADMIN";

export async function getAuthenticatedUser() {
  const session = await verifySession();

  if (!session) {
    return null;
  }

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (!user || !user.isActive) {
    return null;
  }

  return user;
}

export async function getAuthenticatedAppUser() {
  const session = await verifySession("APP");

  if (!session) return null;

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (!user || !user.isActive) return null;

  return user;
}

export async function requireRole(
  allowedRoles: UserRole[]
) {
  const user = await getAuthenticatedUser();

  if (!user) {
    return {
      authorized: false as const,
      status: 401,
      user: null,
    };
  }

  if (!allowedRoles.includes(user.role as UserRole)) {
    return {
      authorized: false as const,
      status: 403,
      user: null,
    };
  }

  return {
    authorized: true as const,
    status: 200,
    user,
  };
}
