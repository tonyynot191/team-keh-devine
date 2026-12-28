import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/permissions";
import CBTPracticeClient from "../app/cbt/CBTPracticeClient";

export const metadata = {
  title: "CBT Practice | Team Keh & Devine",
};

export default async function WebsiteCBTPracticePage() {
  const user = await getAuthenticatedUser();

  if (!user) redirect("/login");

  return <CBTPracticeClient platform="web" />;
}