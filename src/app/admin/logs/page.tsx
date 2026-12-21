"use client";

import React from "react";
import { Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminLogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          System &amp; Audit Logs
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Append-only security record of bootstrap, role, membership, storage, SMTP, and deletion actions.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Audit Stream</CardTitle>
              <CardDescription>Never logs plaintext passwords, tokens, selfies, or embeddings</CardDescription>
            </div>
          </div>
          <Badge variant="warning">Awaiting Supabase Env</Badge>
        </CardHeader>
        <CardContent className="text-[13px] text-[var(--cs-muted-text)]">
          Live entries from `public.audit_logs` will stream here once Supabase is configured.
        </CardContent>
      </Card>
    </div>
  );
}
