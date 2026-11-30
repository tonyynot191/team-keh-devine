from pathlib import Path

files = {
"app/api/admin/users/route.ts": r'''import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

export async function GET() {
  try {
    const access = await requireRole(["ADMIN"]);

    if (!access.authorized) {
      return Response.json(
        { success: false, message: "Administrator access required." },
        { status: access.status, headers }
      );
    }

    const users = await db.orm.public.User.all();

    const safeUsers = users
      .map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );

    return Response.json(
      { success: true, users: safeUsers },
      { headers }
    );
  } catch (error) {
    console.error("Admin users list error:", error);

    return Response.json(
      { success: false, message: "Unable to retrieve users." },
      { status: 500, headers }
    );
  }
}
''',

"app/api/admin/users/[id]/route.ts": r'''import { requireRole } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const access = await requireRole(["ADMIN"]);

    if (!access.authorized) {
      return Response.json(
        { success: false, message: "Administrator access required." },
        { status: access.status, headers }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return Response.json(
        { success: false, message: "Invalid user ID." },
        { status: 400, headers }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { success: false, message: "Invalid request body." },
        { status: 400, headers }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { success: false, message: "Invalid user update." },
        { status: 400, headers }
      );
    }

    const data = body as Record<string, unknown>;
    const allowedKeys = ["isActive", "role"];

    if (
      Object.keys(data).length !== 1 ||
      !Object.keys(data).every((key) => allowedKeys.includes(key))
    ) {
      return Response.json(
        { success: false, message: "Only one supported account change is allowed per request." },
        { status: 400, headers }
      );
    }

    const target = await db.orm.public.User
      .where({ id })
      .first();

    if (!target) {
      return Response.json(
        { success: false, message: "User not found." },
        { status: 404, headers }
      );
    }

    if (target.role === "ADMIN") {
      return Response.json(
        { success: false, message: "Administrator accounts cannot be changed through User Management." },
        { status: 403, headers }
      );
    }

    const updates: { isActive?: boolean; role?: string } = {};

    if (Object.prototype.hasOwnProperty.call(data, "isActive")) {
      if (typeof data.isActive !== "boolean") {
        return Response.json(
          { success: false, message: "Invalid account status." },
          { status: 400, headers }
        );
      }

      if (id === access.user.id && data.isActive === false) {
        return Response.json(
          { success: false, message: "You cannot deactivate your own account." },
          { status: 403, headers }
        );
      }

      updates.isActive = data.isActive;
    }

    if (Object.prototype.hasOwnProperty.call(data, "role")) {
      if (
        data.role !== "STUDENT" &&
        data.role !== "WEBSITE_OWNER"
      ) {
        return Response.json(
          { success: false, message: "Only STUDENT and WEBSITE_OWNER roles can be assigned here." },
          { status: 400, headers }
        );
      }

      updates.role = data.role;
    }

    const updated = await db.orm.public.User
      .where({ id })
      .update(updates);

    if (!updated) {
      return Response.json(
        { success: false, message: "Account could not be updated." },
        { status: 500, headers }
      );
    }

    return Response.json(
      {
        success: true,
        message: "Account updated successfully.",
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          username: updated.username,
          role: updated.role,
          isActive: updated.isActive,
          createdAt: updated.createdAt,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error("Admin user update error:", error);

    return Response.json(
      { success: false, message: "Unable to update this account." },
      { status: 500, headers }
    );
  }
}
''',

"app/admin/users/page.tsx": r'''import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/permissions";
import UsersClient from "./UsersClient";

async function UsersContent() {
  const access = await requireRole(["ADMIN"]);

  if (!access.authorized) {
    redirect(access.status === 401 ? "/login" : "/dashboard");
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Team Keh & Devine
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              User Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View and manage registered platform accounts
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Administration
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <UsersClient />
      </div>
    </main>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <p className="text-sm text-slate-600">Loading user management...</p>
        </main>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
''',

"app/admin/users/UsersClient.tsx": r'''"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type ManagedUser = {
  id: number;
  name: string | null;
  email: string;
  username: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
};

type RoleFilter = "ALL" | "STUDENT" | "WEBSITE_OWNER" | "ADMIN";
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function UsersClient() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load users.");
      }

      setUsers(data.users);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !term ||
        (user.name || "").toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (user.username || "").toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "ALL" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && user.isActive) ||
        (statusFilter === "INACTIVE" && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  async function updateUser(
    user: ManagedUser,
    changes: { isActive?: boolean; role?: string },
    successMessage: string
  ) {
    setPendingId(user.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Account update failed.");
      }

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? data.user : item
        )
      );

      setNotice(successMessage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Account update failed."
      );
    } finally {
      setPendingId(null);
    }
  }

  const activeCount = users.filter((user) => user.isActive).length;
  const inactiveCount = users.length - activeCount;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total accounts</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {users.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active accounts</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive accounts</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {inactiveCount}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Registered Accounts
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search accounts, filter by role and manage account access.
          </p>
        </div>

        <div className="mb-5 grid gap-3 md:grid-cols-3">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or username..."
            className="min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 md:col-span-1"
          />

          <select
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(event.target.value as RoleFilter)
            }
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm"
          >
            <option value="ALL">All roles</option>
            <option value="STUDENT">Student</option>
            <option value="WEBSITE_OWNER">Website Owner</option>
            <option value="ADMIN">Administrator</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm"
          >
            <option value="ALL">All account statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {notice}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading registered accounts...
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
            No accounts match your search or filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-3">User</th>
                  <th className="px-3 py-3">Role</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Joined</th>
                  <th className="px-3 py-3">Account Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const isPending = pendingId === user.id;
                  const isAdmin = user.role === "ADMIN";

                  return (
                    <tr
                      key={user.id}
                      className="border-b border-slate-100 align-top last:border-0"
                    >
                      <td className="px-3 py-4">
                        <p className="font-semibold text-slate-900">
                          {user.name || "Unnamed user"}
                        </p>
                        <p className="mt-1 text-slate-600">{user.email}</p>
                        {user.username && (
                          <p className="mt-1 text-xs text-slate-400">
                            @{user.username}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {user.role}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            user.isActive
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-3 py-4 text-slate-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-3 py-4">
                        {isAdmin ? (
                          <span className="text-xs font-medium text-slate-400">
                            Protected administrator
                          </span>
                        ) : (
                          <div className="flex min-w-[190px] flex-col items-start gap-3">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                updateUser(
                                  user,
                                  { isActive: !user.isActive },
                                  user.isActive
                                    ? "Account deactivated."
                                    : "Account activated."
                                )
                              }
                              className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                                user.isActive
                                  ? "bg-red-50 text-red-700 hover:bg-red-100"
                                  : "bg-green-50 text-green-700 hover:bg-green-100"
                              }`}
                            >
                              {isPending
                                ? "Updating..."
                                : user.isActive
                                  ? "Deactivate account"
                                  : "Activate account"}
                            </button>

                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                updateUser(
                                  user,
                                  {
                                    role:
                                      user.role === "WEBSITE_OWNER"
                                        ? "STUDENT"
                                        : "WEBSITE_OWNER",
                                  },
                                  user.role === "WEBSITE_OWNER"
                                    ? "Role changed to STUDENT."
                                    : "Role changed to WEBSITE_OWNER."
                                )
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              {isPending
                                ? "Updating..."
                                : user.role === "WEBSITE_OWNER"
                                  ? "Change to Student"
                                  : "Change to Website Owner"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Showing {filteredUsers.length} of {users.length} accounts
          </p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh accounts
          </button>
        </div>
      </section>
    </div>
  );
}
''',
}

for filename, content in files.items():
    path = Path(filename)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(f"Created/updated: {filename}")

admin_path = Path("app/admin/page.tsx")
admin = admin_path.read_text(encoding="utf-8")

old = '''                <p className="mt-4 text-xs font-semibold text-blue-700">
                  Planned module
                </p>'''

new = '''                {title === "User Management" ? (
                  <a
                    href="/admin/users"
                    className="mt-4 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Open User Management
                  </a>
                ) : (
                  <p className="mt-4 text-xs font-semibold text-blue-700">
                    Planned module
                  </p>
                )}'''

if admin.count(old) != 1:
    raise RuntimeError("Could not safely locate the User Management module card.")

admin_path.write_text(admin.replace(old, new, 1), encoding="utf-8")
print("Connected User Management from the Admin Overview.")
print("User Management implementation batch completed.")
