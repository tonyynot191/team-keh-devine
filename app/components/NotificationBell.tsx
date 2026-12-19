
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { appLink } from "@/lib/app-links";
import { Settings } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

type Cursor = {
  before: string;
  beforeId: number;
};

type NotificationResponse = {
  success: boolean;
  message?: string;
  notifications?: NotificationItem[];
  unreadCount?: number;
  hasMore?: boolean;
  nextCursor?: Cursor | null;
};

function formatTime(value: string) {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "";

  const difference = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}

export default function NotificationBell({
  appMode = false,
}: {
  appMode?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<Cursor | null>(null);
  const [markingIds, setMarkingIds] = useState<number[]>([]);
  const [markingAll, setMarkingAll] = useState(false);

  const requestInProgress = useRef(false);
  const moreRequestInProgress = useRef(false);
  const readInProgress = useRef(new Set<number>());
  const hasLoadedRef = useRef(false);

  const loadNotifications = useCallback(async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/notifications", {
        method: "GET",
        cache: "no-store",
        headers: appMode ? { "x-team-keh-client": "app" } : undefined,
      });

      if (response.status === 401) {
        setAuthenticated(false);
        setNotifications([]);
        setUnreadCount(0);
        setHasMore(false);
        setNextCursor(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load notifications.");
      }

      const data = (await response.json()) as NotificationResponse;

      if (!data.success) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setAuthenticated(true);
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setHasMore(data.hasMore ?? false);
      setNextCursor(data.nextCursor ?? null);
      hasLoadedRef.current = true;
    } catch {
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
      requestInProgress.current = false;
    }
  }, []);

  const loadMoreNotifications = async () => {
    if (
      moreRequestInProgress.current ||
      !hasMore ||
      !nextCursor ||
      loadingMore
    ) {
      return;
    }

    moreRequestInProgress.current = true;
    setLoadingMore(true);
    setError("");

    try {
      const params = new URLSearchParams({
        before: nextCursor.before,
        beforeId: String(nextCursor.beforeId),
      });

      const response = await fetch(
        `/api/notifications?${params.toString()}`,
        {
          cache: "no-store",
          headers: appMode ? { "x-team-keh-client": "app" } : undefined,
        }
      );

      if (response.status === 401) {
        setAuthenticated(false);
        setNotifications([]);
        setUnreadCount(0);
        setHasMore(false);
        setNextCursor(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load older notifications.");
      }

      const data = (await response.json()) as NotificationResponse;

      if (!data.success) {
        throw new Error(
          data.message || "Unable to load older notifications."
        );
      }

      setAuthenticated(true);

      setNotifications((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        const newItems = (data.notifications ?? []).filter(
          (item) => !existingIds.has(item.id)
        );

        return [...current, ...newItems];
      });

      setUnreadCount(data.unreadCount ?? 0);
      setHasMore(data.hasMore ?? false);
      setNextCursor(data.nextCursor ?? null);
    } catch {
      setError("Unable to load older notifications. Please try again.");
    } finally {
      setLoadingMore(false);
      moreRequestInProgress.current = false;
    }
  };

  // Load notifications as soon as the bell mounts.
  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  // Keep the unread badge updated while the panel is closed.
  useEffect(() => {
    if (authenticated !== true) return;

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") {
        void loadNotifications();
      }
    };

    const interval = window.setInterval(refreshIfVisible, 60000);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [authenticated, loadNotifications]);

  // Refresh on a new push, and close the panel on Back or Forward.
  useEffect(() => {
    const refresh = () => void loadNotifications();
    const close = () => setOpen(false);
    window.addEventListener("tkd:push", refresh);
    window.addEventListener("popstate", close);
    return () => {
      window.removeEventListener("tkd:push", refresh);
      window.removeEventListener("popstate", close);
    };
  }, [loadNotifications]);

  const markAsRead = async (id: number) => {
    const notification = notifications.find((item) => item.id === id);

    if (
      !notification ||
      notification.isRead ||
      readInProgress.current.has(id)
    ) {
      return;
    }

    readInProgress.current.add(id);
    setMarkingIds((current) => [...current, id]);

    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
        headers: appMode ? { "x-team-keh-client": "app" } : undefined,
      });

      if (!response.ok) {
        throw new Error("Unable to update notification.");
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } finally {
      readInProgress.current.delete(id);
      setMarkingIds((current) => current.filter((item) => item !== id));
    }
  };

  const markAllAsRead = async () => {
    if (markingAll || unreadCount === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "PATCH",
        headers: appMode ? { "x-team-keh-client": "app" } : undefined,
      });

      if (!response.ok) {
        throw new Error("Unable to update notifications.");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
      readInProgress.current.clear();
      setMarkingIds([]);
    } catch {
      setError("Unable to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const visibleNotifications = notifications.filter((item) =>
    filter === "UNREAD" ? !item.isRead : true
  );

  if (authenticated === false) return null;

  return (
    <div
      className={`relative shrink-0 ${
        appMode ? "app-notification-bell" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);

          if (nextOpen && !hasLoadedRef.current) {
            void loadNotifications();
          }
        }}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative flex h-11 w-11 items-center justify-center border shadow-sm transition ${
          appMode
            ? "rounded-full border-white/30 bg-white/15 text-white hover:bg-white/25"
            : "rounded-xl border-slate-200 bg-white text-[#10264A] hover:border-blue-200 hover:bg-blue-50"
        }`}
      >
        <svg
          className="h-6 w-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && createPortal(
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-slate-900/20"
          />

          <section
            role="dialog"
            aria-label="Notifications"
            className="fixed left-3 right-3 top-[84px] z-[100] mx-auto flex max-h-[min(70vh,600px)] w-auto max-w-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-auto sm:right-6 sm:mx-0 sm:w-[390px]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div>
                <h2 className="text-base font-bold text-[#10264A]">
                  Notifications
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {unreadCount} unread
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notification panel"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFilter("ALL")}
                  className={`rounded-lg px-3 py-2 text-xs font-bold ${
                    filter === "ALL"
                      ? "bg-blue-50 text-[#10264A]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  All
                </button>

                <button
                  type="button"
                  onClick={() => setFilter("UNREAD")}
                  className={`rounded-lg px-3 py-2 text-xs font-bold ${
                    filter === "UNREAD"
                      ? "bg-blue-50 text-[#10264A]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  Unread
                </button>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={() => void markAllAsRead()}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                >
                  {markingAll ? "Updating..." : "Mark all read"}
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-slate-500">
                  Loading notifications...
                </p>
              ) : error && notifications.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-sm text-red-600">{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadNotifications()}
                    className="mt-3 text-sm font-bold text-blue-700"
                  >
                    Try again
                  </button>
                </div>
              ) : visibleNotifications.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <svg
                      className="h-6 w-6"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      aria-hidden="true"
                    >
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M10 21h4" />
                    </svg>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    {filter === "UNREAD"
                      ? "You're all caught up"
                      : "No notifications yet"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    New updates will appear here.
                  </p>
                </div>
              ) : (
                visibleNotifications.map((item) => (
                  <div
                    key={item.id}
                    className={`border-b border-slate-100 px-4 py-4 transition hover:bg-slate-50 ${
                      item.isRead ? "bg-white" : "bg-blue-50/50"
                    }`}
                  >
                    <div className="flex gap-3">
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          item.isRead ? "bg-slate-200" : "bg-blue-600"
                        }`}
                      />

                      <div className="min-w-0 flex-1">
                        {item.link ? (
                          <Link
                            href={appMode ? appLink(item.link) : item.link}
                            onClick={async (event) => {
                              event.preventDefault();
                              const link = item.link!;
                              setOpen(false);
                              // Open the page even if saving "read" fails.
                              await markAsRead(item.id).catch(() => {});
                              router.push(appMode ? appLink(link) : link);
                            }}
                            className="block"
                          >
                            <p className="text-sm font-bold text-[#10264A]">
                              {item.title}
                            </p>
                            <p className="mt-1 text-sm leading-5 text-slate-600">
                              {item.message}
                            </p>
                          </Link>
                        ) : (
                          <>
                            <p className="text-sm font-bold text-[#10264A]">
                              {item.title}
                            </p>
                            <p className="mt-1 text-sm leading-5 text-slate-600">
                              {item.message}
                            </p>
                          </>
                        )}

                        <p className="mt-2 text-[11px] font-medium text-slate-400">
                          {formatTime(item.createdAt)}
                        </p>
                      </div>

                      {!item.isRead && (
                        <button
                          type="button"
                          disabled={markingIds.includes(item.id)}
                          onClick={() =>
                            void markAsRead(item.id).catch(() =>
                              setError("Unable to update notification.")
                            )
                          }
                          className="shrink-0 self-start text-[11px] font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                        >
                          {markingIds.includes(item.id)
                            ? "Updating..."
                            : "Mark read"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}

              {error && notifications.length > 0 && (
                <p className="px-4 py-3 text-center text-xs text-red-600">
                  {error}
                </p>
              )}

              {hasMore && (
                <div className="px-4 py-4 text-center">
                  <button
                    type="button"
                    onClick={() => void loadMoreNotifications()}
                    disabled={loadingMore}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    {loadingMore ? "Loading..." : "Load older notifications"}
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-4 py-3">
  {appMode ? (
    <div className="flex items-center justify-between">
      <Link
        href="/app/services?section=announcements"
        onClick={() => setOpen(false)}
        className="text-xs font-bold text-blue-700 hover:text-blue-900"
      >
        Announcements
      </Link>
      <Link
        href="/app/notifications/settings"
        onClick={() => setOpen(false)}
        aria-label="Notification settings"
        className="rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-900"
      >
        <Settings size={18} />
      </Link>
    </div>
  ) : (
    <div className="text-center">
      <Link
        href="/dashboard"
        onClick={() => setOpen(false)}
        className="text-xs font-bold text-blue-700 hover:text-blue-900"
      >
        Go to dashboard
      </Link>
    </div>
  )}
</div>
          </section>
        </>,
        document.body
      )}
    </div>
  );
}



