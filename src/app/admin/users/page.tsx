"use client";

import React, { useMemo, useState } from "react";
import { Loader2, RefreshCw, Search, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminOverview } from "@/components/admin/use-admin-overview";
import { cn } from "@/lib/utils";

export default function AdminUsersPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const [query, setQuery] = useState("");

  const users = useMemo(() => {
    const list = data?.users ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((u) =>
      `${u.full_name} ${u.email ?? ""} ${u.phone ?? ""} ${u.platform_role} ${u.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [data?.users, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            Users &amp; Platform Roles
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Platform role elevation is protected by a PostgreSQL trigger blocking non-service-role changes.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void reload()} disabled={loading}>
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Registered Accounts ({users.length})</CardTitle>
              <CardDescription>Live records from public.profiles &amp; Supabase Auth</CardDescription>
            </div>
          </div>
          <div className="relative min-w-[210px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email..."
              className="h-9 w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] pr-3 pl-8 text-[12.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:bg-[var(--cs-surface)] focus:outline-none"
            />
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="cs-tint-danger rounded-[10px] p-4 text-[13px]">{error}</div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[var(--cs-muted-text)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--cs-primary)]" />
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--cs-muted-text)]">
              No registered user accounts yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email / Phone</th>
                    <th className="py-2.5 pr-4">Platform Role</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--cs-surface-muted)]">
                      <td className="py-3 pr-4 font-semibold text-[var(--cs-text)]">
                        {u.full_name || "Unnamed User"}
                      </td>
                      <td className="py-3 pr-4 text-[var(--cs-muted-text)]">
                        {u.email || u.phone || "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.platform_role === "SUPER_ADMIN" ? "danger" : "neutral"}>
                          {u.platform_role}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.status === "active" ? "success" : "warning"} dot className="capitalize">
                          {u.status}
                        </Badge>
                      </td>
                      <td className="tabular-nums py-3 text-[12px] text-[var(--cs-muted-text)]">
                        {new Date(u.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
