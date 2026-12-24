"use client";

import React, { useMemo, useState } from "react";
import { Activity, Loader2, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminOverview } from "@/components/admin/use-admin-overview";
import { cn } from "@/lib/utils";

export default function AdminLogsPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const [query, setQuery] = useState("");

  const logs = useMemo(() => {
    const list = data?.logs ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((l) =>
      `${l.action} ${l.actor_role ?? ""} ${l.target_type} ${JSON.stringify(l.metadata ?? {})}`
        .toLowerCase()
        .includes(q)
    );
  }, [data?.logs, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            System &amp; Audit Logs
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Append-only security record of bootstrap, role, membership, storage, SMTP, and deletion actions.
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
              <Activity className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Audit Stream ({logs.length})</CardTitle>
              <CardDescription>Never logs plaintext passwords, tokens, selfies, or embeddings</CardDescription>
            </div>
          </div>
          <div className="relative min-w-[210px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search action, target..."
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
              Loading audit logs...
            </div>
          ) : logs.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--cs-muted-text)]">
              No audit events recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Actor Role</th>
                    <th className="py-2.5 pr-4">Target</th>
                    <th className="py-2.5 pr-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-[var(--cs-surface-muted)]">
                      <td className="py-3 pr-4 font-mono text-[12.5px] font-medium text-[var(--cs-text)]">
                        {l.action}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={l.actor_role === "SUPER_ADMIN" ? "danger" : "neutral"}>
                          {l.actor_role || "SYSTEM"}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-[12.5px] text-[var(--cs-muted-text)]">
                        {l.target_type}
                        {l.target_id ? ` (${l.target_id.slice(0, 8)}...)` : ""}
                      </td>
                      <td className="tabular-nums py-3 text-[12px] text-[var(--cs-muted-text)]">
                        {new Date(l.created_at).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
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
