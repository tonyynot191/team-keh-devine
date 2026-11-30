"use client";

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
