import { connection } from "next/server";
import { redirect } from "next/navigation";
import { db } from "@/src/prisma/db";
import { verifySession } from "@/lib/auth/session";
import MobileAppHomeClient, {
  type AppUser,
} from "../MobileAppHomeClient";

export default async function MobileAppHomePage({
  preview = false,
}: {
  preview?: boolean;
}) {
  await connection();

  const session = await verifySession("APP");

  if (!session) {
    return <MobileAppHomeClient initialUser={null} />;
  }

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (user === null || !user.isActive) {
    if (preview) {
      return <MobileAppHomeClient initialUser={null} />;
    }

    redirect("/app/login?next=%2Fapp");
  }

  const initialUser: AppUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: user.role,
  };

  return <MobileAppHomeClient initialUser={initialUser} />;
}
