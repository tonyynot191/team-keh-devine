import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Bell, ChevronRight, Settings, ShieldCheck, Ticket } from "lucide-react";
import { db } from "@/src/prisma/db";
import { verifySession } from "@/lib/auth/session";
import { formatNaira } from "@/lib/format-naira";
import { loadStudentOrders } from "@/lib/profile-data";
import TicketQr from "@/app/dashboard/TicketQr";
import TicketOrderActions from "@/app/dashboard/TicketOrderActions";
import ProfilePhoto from "../profile/ProfilePhoto";

const roles: Record<string, string> = { STUDENT: "Student", ADMIN: "Administrator" };

function formatDate(value: Date | string) {
  return new Date(value).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

function Row({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href={href} className="flex min-h-16 items-center gap-4 px-4 py-3 active:bg-slate-100">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="block text-sm text-slate-500">{text}</span>
      </span>
      <ChevronRight size={20} className="shrink-0 text-slate-400" aria-hidden="true" />
    </Link>
  );
}

export default async function MobileProfileView({ preview = false }: { preview?: boolean }) {
  await connection();
  const session = await verifySession("APP");
  if (!session) {
    if (preview) return <div className="bg-slate-50" />;
    redirect("/app/login");
  }
  const user = await db.orm.public.User.where({ id: session.userId }).first();
  if (!user || !user.isActive) {
    if (preview) return <div className="bg-slate-50" />;
    redirect("/app/login");
  }

  const websites = await db.orm.public.Website.where({ ownerId: user.id }).all();
  const orders = user.role === "STUDENT" ? await loadStudentOrders(user.id) : [];
  const name = user.name || user.username || "Student";

  return (
    <main className="min-w-0 bg-slate-50">
      <header className="bg-linear-to-b from-[#0B2045] to-[#10264A] px-5 pb-8 pt-10 text-center text-white">
        <div className="flex justify-center">
          <ProfilePhoto name={name} imageUrl={user.profileImageUrl ?? null} />
        </div>
        <h1 className="mt-3 break-words text-2xl font-extrabold">{name}</h1>
        {user.username && <p className="text-sm text-blue-100">@{user.username}</p>}
        <p className="mt-1 break-all text-sm text-blue-100">{user.email}</p>
        <span className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide">
          {roles[user.role] ?? user.role}
        </span>
      </header>

      <div className="mx-auto w-full max-w-xl space-y-5 px-4 py-5">
        <section className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Row href="/app/profile/settings" icon={<Settings size={21} />} title="Profile settings" text="Picture, appearance and password" />
          <Row href="/app/notifications/settings" icon={<Bell size={21} />} title="Notification preferences" text="Email, in-app and push alerts" />
          {user.role === "ADMIN" && (
            <Row href="/admin" icon={<ShieldCheck size={21} />} title="Admin control panel" text="Manage the platform" />
          )}
        </section>

        {user.role === "STUDENT" && (
          <section aria-labelledby="tickets" className="min-w-0">
            <h2 id="tickets" className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Ticket size={20} aria-hidden="true" /> My Event Tickets
            </h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <p className="text-sm text-slate-600">You have not registered for any events yet.</p>
                <Link href="/events" className="mt-3 inline-flex min-h-11 items-center font-bold text-blue-700">
                  Browse events
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <article key={order.id} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="p-4">
                      <h3 className="break-words text-base font-bold leading-snug text-slate-900">{order.eventTitle}</h3>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                          order.status === "CONFIRMED"
                            ? "bg-green-100 text-green-800"
                            : order.status === "PENDING_PAYMENT"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {order.status.replaceAll("_", " ")}
                      </span>
                      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-slate-500">Order</dt>
                        <dd className="min-w-0 break-all font-semibold text-slate-900">{order.orderNumber}</dd>
                        <dt className="text-slate-500">Total</dt>
                        <dd className="font-bold text-slate-900">{formatNaira(order.totalAmountKobo)}</dd>
                        <dt className="text-slate-500">Registered</dt>
                        <dd className="text-slate-900">{formatDate(order.createdAt)}</dd>
                      </dl>
                      {order.status === "PENDING_PAYMENT" && order.paymentStatus === "PENDING" && (
                        <TicketOrderActions orderId={order.id} expiresAt={order.expiresAt} />
                      )}
                    </div>
                    <div className="space-y-3 border-t border-slate-100 bg-slate-50 p-3">
                      {order.tickets.map((ticket) => (
                        <div key={ticket.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                          <p className="break-words font-semibold text-slate-900">{ticket.ticketTypeName}</p>
                          <p className="mt-1 break-all text-xs text-slate-500">Ticket number: {ticket.ticketNumber}</p>
                          <p className="mt-1 text-xs font-bold text-slate-700">Ticket status: {ticket.status.replaceAll("_", " ")}</p>
                          {ticket.status === "CONFIRMED" ? (
                            <TicketQr token={ticket.qrToken} ticketNumber={ticket.ticketNumber} />
                          ) : (
                            <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-bold leading-6 text-amber-900">
                              This ticket is not yet confirmed. Its entry QR code will become available after payment verification.
                            </p>
                          )}
                        </div>
                      ))}
                      {order.tickets.length === 0 && (
                        <p className="text-sm text-slate-500">No tickets are attached to this order.</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">My Websites</h2>
          {websites.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">You haven&apos;t created any websites yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {websites.map((website) => (
                <li key={website.id} className="rounded-xl border border-slate-200 p-3">
                  <p className="break-words font-semibold text-slate-900">{website.name}</p>
                  <p className="text-sm text-slate-500">Status: {website.status}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
