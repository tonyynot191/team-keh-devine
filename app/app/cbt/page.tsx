import { redirect } from "next/navigation";
import { getAuthenticatedAppUser, getAuthenticatedUser } from "@/lib/auth/permissions";
import CBTPracticeClient from "./CBTPracticeClient";
export const metadata={title:"CBT Practice | Team Keh & Devine"};
export default async function CBTPracticePage(){const user=(await getAuthenticatedAppUser()) ?? (await getAuthenticatedUser());if(!user)redirect("/login");return <CBTPracticeClient/>}
