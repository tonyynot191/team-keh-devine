import {redirect} from 'next/navigation';
import Link from 'next/link';
import {requireRole} from '@/lib/auth/permissions';
import CBTAdminClient from './CBTAdminClient';
export const metadata={title:'CBT Management | Team Keh & Devine'};
export default async function CBTAdminPage(){const access=await requireRole(['ADMIN']);if(!access.authorized)redirect(access.status===401?'/login':'/dashboard');return <><div className="border-b bg-white px-4 py-3"><div className="mx-auto flex max-w-7xl justify-between"><span className="font-bold">CBT Administration</span><Link href="/admin" className="text-sm font-semibold text-indigo-700">Back to Admin</Link></div></div><CBTAdminClient/></>}
