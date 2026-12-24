"use client";

import React, { useMemo, useState } from "react";
import { Building2, Loader2, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { formatStorageBytes, useAdminOverview } from "@/components/admin/use-admin-overview";
import { cn } from "@/lib/utils";

export default function AdminStudiosPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const studios = useMemo(() => {
    const list = data?.studios ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) => `${s.name} ${s.slug} ${s.plan_tier} ${s.status}`.toLowerCase().includes(q));
  }, [data?.studios, query]);

  const toggleStatus = async (id: string, current: string) => {
    const nextStatus = current === "active" ? "suspended" : "active";
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/studios/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Update failed.");
      toast({
        variant: nextStatus === "active" ? "success" : "warning",
        title: nextStatus === "active" ? "Studio activated" : "Studio suspended",
      });
      await reload();
    } catch (err) {
      toast({
        variant: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Could not update studio.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">Studios</h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Activate, suspend, and inspect registered studio workspaces across the platform.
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
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Studio Directory ({studios.length})</CardTitle>
              <CardDescription>Live records from PostgreSQL table public.studios</CardDescription>
            </div>
          </div>
          <div className="relative min-w-[210px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cs-muted-text)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search studio, plan..."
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
              Loading studios...
            </div>
          ) : studios.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--cs-muted-text)]">
              No studios registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--cs-border)] text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="py-2.5 pr-4">Studio</th>
                    <th className="py-2.5 pr-4">Slug</th>
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Quota</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Created</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {studios.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--cs-surface-muted)]">
                      <td className="py-3 pr-4 font-semibold text-[var(--cs-text)]">{s.name}</td>
                      <td className="py-3 pr-4 font-mono text-[12px] text-[var(--cs-muted-text)]">{s.slug}</td>
                      <td className="py-3 pr-4 capitalize text-[var(--cs-text)]">{s.plan_tier}</td>
                      <td className="tabular-nums py-3 pr-4 text-[var(--cs-muted-text)]">
                        {formatStorageBytes(Number(s.storage_quota_bytes ?? 0))}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={s.status === "active" ? "success" : "danger"} dot className="capitalize">
                          {s.status}
                        </Badge>
                      </td>
                      <td className="tabular-nums py-3 pr-4 text-[12px] text-[var(--cs-muted-text)]">
                        {new Date(s.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant={s.status === "active" ? "secondary" : "primary"}
                          loading={busyId === s.id}
                          onClick={() => void toggleStatus(s.id, s.status)}
                        >
                          {s.status === "active" ? "Suspend" : "Activate"}
                        </Button>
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
