
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { db } from "@/src/prisma/db";
import { verifySession } from "@/lib/auth/session";
import { connection } from "next/server";
import TicketQr from "./TicketQr";
import TicketOrderActions from "./TicketOrderActions";
import { Settings } from "lucide-react";

function formatPrice(priceKobo: number) {
  if (priceKobo === 0) return "Free";

  return `?${(priceKobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: Date | string) {
  return new Date(value).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

async function ProtectedDashboard({
  loginPath = "/login",
  showMobileSettingsLink = false,
}: {
  loginPath?: string;
  showMobileSettingsLink?: boolean;
}) {
  await connection();

  const session = await verifySession();

  if (!session) redirect(loginPath);

  const user = await db.orm.public.User
    .where({ id: session.userId })
    .first();

  if (!user || !user.isActive) redirect(loginPath);

  const websites = await db.orm.public.Website
    .where({ ownerId: user.id })
    .all();

  let studentOrders: Array<{
    id: number;
    orderNumber: string;
    totalAmountKobo: number;
    status: string;
    paymentStatus: string;
    createdAt: Date;
    expiresAt: Date | null;
    eventTitle: string;
    tickets: Array<{
      id: number;
      ticketNumber: string;
      qrToken: string;
      status: string;
      ticketTypeName: string;
    }>;
  }> = [];

  if (user.role === "STUDENT") {
    const [allOrders, allTickets, allEvents, allTicketTypes] =
      await Promise.all([
        db.orm.public.TicketOrder.all(),
        db.orm.public.EventTicket.all(),
        db.orm.public.Event.all(),
        db.orm.public.TicketType.all(),
      ]);

    const userOrders = allOrders
      .filter((order) => order.userId === user.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

    studentOrders = userOrders.map((order) => {
      const event = allEvents.find(
        (item) => item.id === order.eventId
      );

      const orderTickets = allTickets
        .filter((ticket) => ticket.orderId === order.id)
        .map((ticket) => {
          const ticketType = allTicketTypes.find(
            (item) => item.id === ticket.ticketTypeId
          );

          return {
            id: ticket.id,
            ticketNumber: ticket.ticketNumber,
            qrToken: ticket.qrToken,
            status: ticket.status,
            ticketTypeName: ticketType?.name || "Event Ticket",
          };
        });

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        totalAmountKobo: order.totalAmountKobo,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        expiresAt: order.expiresAt,
        eventTitle: event?.title || "Event",
        tickets: orderTickets,
      };
    });
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 pb-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {showMobileSettingsLink && (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-xl font-bold text-blue-800">
                {user.profileImageUrl ? (
                  <img
                    src={user.profileImageUrl}
                    alt="Profile picture"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (user.name || user.username || "S").charAt(0).toUpperCase()
                )}
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Welcome, {user.name || "User"}
              </h1>

            <p className="mt-2 text-slate-600">{user.email}</p>

            <p className="mt-1 text-sm text-slate-500">
              Account role: {user.role}
            </p>
            </div>
          </div>

          {user.role === "ADMIN" && (
            <a
              href="/admin"
              className="rounded-xl bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800"
            >
              Admin Control Panel
            </a>
          )}

          {showMobileSettingsLink ? (
            <a
              href="/app/profile/settings"
              aria-label="Profile settings"
              title="Profile settings"
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              <Settings size={23} />
            </a>
          ) : (
            <form
              action={`/api/auth/logout?next=${encodeURIComponent(loginPath)}`}
              method="POST"
            >
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700"
              >
                Logout
              </button>
            </form>
          )}
        </div>

        {user.role === "STUDENT" && (
          <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                My Event Tickets
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View your event registrations, ticket numbers and entry QR codes.
              </p>
            </div>

            {studentOrders.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
                You have not registered for any events yet.

                <a
                  href="/events"
                  className="ml-1 font-semibold text-blue-700 hover:underline"
                >
                  Browse events
                </a>
              </div>
            ) : (
              <div className="space-y-5">
                {studentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {order.eventTitle}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Order: {order.orderNumber}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Registered: {formatDate(order.createdAt)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-slate-900">
                          {formatPrice(order.totalAmountKobo)}
                        </p>

                        <span
                          className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            order.status === "CONFIRMED"
                              ? "bg-green-100 text-green-800"
                              : order.status === "PENDING_PAYMENT"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {order.status.replaceAll("_", " ")}
                        </span>
                      </div>
                    </div>

                    {order.status === "PENDING_PAYMENT" &&
                      order.paymentStatus === "PENDING" && (
                        <TicketOrderActions
                          orderId={order.id}
                          expiresAt={order.expiresAt}
                        />
                      )}

                    <div className="mt-5 space-y-4">
                      {order.tickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          className="rounded-lg bg-slate-50 p-4"
                        >
                          <p className="font-semibold text-slate-900">
                            {ticket.ticketTypeName}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Ticket number: {ticket.ticketNumber}
                          </p>

                          <p className="mt-2 text-xs font-semibold text-slate-600">
                            Ticket status: {ticket.status.replaceAll("_", " ")}
                          </p>

                          {ticket.status === "CONFIRMED" ? (
                            <TicketQr
                              token={ticket.qrToken}
                              ticketNumber={ticket.ticketNumber}
                            />
                          ) : (
                            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                              This ticket is not yet confirmed. Its entry QR
                              code will become available after payment
                              verification.
                            </div>
                          )}
                        </div>
                      ))}

                      {order.tickets.length === 0 && (
                        <p className="text-sm text-slate-500">
                          No tickets are attached to this order.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Account Settings
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your account preferences and notification settings.
            </p>
          </div>

          <a
            href="/dashboard/notifications"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50"
          >
            <div>
              <h3 className="font-semibold text-slate-900">
                Notification Preferences
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Control email, in-app, push and notification category preferences.
              </p>
            </div>

            <span className="font-semibold text-blue-700">
              Manage ?
            </span>
          </a>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-bold text-slate-900">
            My Websites
          </h2>

          {websites.length === 0 ? (
            <p className="text-slate-500">
              You haven't created any websites yet.
            </p>
          ) : (
            <div className="space-y-3">
              {websites.map((website) => (
                <div
                  key={website.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <h3 className="font-semibold text-slate-900">
                    {website.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Status: {website.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
export default function DashboardPage({
  loginPath = "/login",
  showLoadingFallback = true,
  showMobileSettingsLink = false,
}: {
  loginPath?: string;
  showLoadingFallback?: boolean;
  showMobileSettingsLink?: boolean;
}) {
  return (
    <Suspense
      fallback={
        showLoadingFallback ? (
          <p className="p-6">Loading dashboard...</p>
        ) : (
          <main className="min-h-screen bg-slate-50 p-6 pb-24">
            <div className="mx-auto max-w-5xl animate-pulse space-y-6">
              <div className="h-9 w-64 rounded-lg bg-slate-200" />
              <div className="h-4 w-48 rounded bg-slate-200" />
              <div className="h-48 rounded-2xl bg-white shadow-sm" />
              <div className="h-40 rounded-2xl bg-white shadow-sm" />
              <div className="h-48 rounded-2xl bg-white shadow-sm" />
            </div>
          </main>
        )
      }
    >
      <ProtectedDashboard loginPath={loginPath} showMobileSettingsLink={showMobileSettingsLink} />
    </Suspense>
  );
}







