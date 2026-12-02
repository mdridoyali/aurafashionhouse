"use client";

import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { BadgeCheck, AlertCircle, Lock } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProviders";
import { UserAvatar } from "@/components/shared/UserAvatar";
import type { UserRole } from "@/lib/auth/rbac";

interface UserRow {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  emailVerified?: boolean;
  role: UserRole;
  isBlocked: boolean;
}

interface RoleLogRow {
  _id: string;
  targetEmail: string;
  changedByEmail: string;
  previousRole: string;
  newRole: string;
  reason?: string;
  createdAt: string;
}

export function AdminUsersClient() {
  const { user: currentUser, toast } = useStore();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<RoleLogRow[]>([]);

  const loadAll = useCallback(async () => {
    const [uRes, lRes] = await Promise.all([
      fetch("/api/staff/users", { cache: "no-store" }),
      fetch("/api/admin/role-logs", { cache: "no-store" }),
    ]);
    const [uJson, lJson] = await Promise.all([uRes.json(), lRes.json()]);
    if (uJson.ok) setUsers(uJson.data.users);
    if (lJson.ok) setLogs(lJson.data.logs);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadAll());
  }, [loadAll]);

  const handleRoleChange = async (user: UserRow, nextRole: "user" | "moderator") => {
    if (user._id === currentUser?.id) {
      toast("You cannot change your own role.", "error");
      return;
    }
    if (user.role === "admin") {
      toast("Admin accounts are protected and cannot be modified.", "error");
      return;
    }

    const confirm = await Swal.fire({
      title: `Change ${user.email} role to ${nextRole === "moderator" ? "Moderator" : "User"}?`,
      input: "text",
      inputLabel: "Audit Reason (optional)",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0a0a0a",
      confirmButtonText: "Confirm Role Change",
    });
    if (!confirm.isConfirmed) {
      void loadAll();
      return;
    }

    const res = await fetch(`/api/admin/users/${user._id}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole, reason: confirm.value }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Role change failed.", "error");
      void loadAll();
      return;
    }
    toast(`Role updated to ${nextRole}`);
    void loadAll();
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Roles &amp; Admin Access</h1>
        <p className="text-sm text-neutral-500">
          Admins can assign or revoke Moderator access (User ↔ Moderator). Admin accounts and your
          own role are protected.
        </p>
      </div>

      <div className="border border-neutral-200 rounded-2xl bg-white overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-neutral-200 text-xs text-neutral-500 bg-neutral-50">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Verification</th>
              <th className="py-3 px-4">Current Role</th>
              <th className="py-3 px-4 text-right">Assign Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = currentUser?.id === u._id;
              const isAdminTarget = u.role === "admin";
              const canEditRole = !isSelf && !isAdminTarget;

              return (
                <tr key={u._id} className="border-b border-neutral-100">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar src={u.photoURL} name={u.name} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {u.name}
                          {isSelf && (
                            <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {u.emailVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Unverified
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 capitalize font-medium">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === "admin"
                          ? "bg-neutral-950 text-white"
                          : u.role === "moderator"
                            ? "bg-orange-50 text-[#c2410c] border border-orange-200"
                            : "bg-neutral-100 text-neutral-700"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {canEditRole ? (
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void handleRoleChange(u, e.target.value as "user" | "moderator")
                        }
                        className="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-semibold bg-white"
                      >
                        <option value="user">user</option>
                        <option value="moderator">moderator</option>
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-neutral-400">
                        <Lock className="w-3 h-3" />
                        {isSelf ? "Self (Protected)" : "Admin (Protected)"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">Role Change Audit Log</h2>
        <div className="border border-neutral-200 rounded-2xl bg-white overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 bg-neutral-50">
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Change</th>
                <th className="py-2.5 px-4">Changed By</th>
                <th className="py-2.5 px-4">Reason</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id} className="border-b border-neutral-100">
                  <td className="py-2.5 px-4 text-neutral-500 whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="py-2.5 px-4 font-medium">{log.targetEmail}</td>
                  <td className="py-2.5 px-4">
                    {log.previousRole} → <strong>{log.newRole}</strong>
                  </td>
                  <td className="py-2.5 px-4">{log.changedByEmail}</td>
                  <td className="py-2.5 px-4 text-neutral-600">{log.reason || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
