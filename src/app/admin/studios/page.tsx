"use client";

import React from "react";
import { Building2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminStudiosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">Studios</h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Activate, suspend, and inspect registered studio workspaces across the platform.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Studio Directory</CardTitle>
              <CardDescription>Backed by PostgreSQL table `public.studios`</CardDescription>
            </div>
          </div>
          <Badge variant="warning">Awaiting Supabase Env</Badge>
        </CardHeader>
        <CardContent className="text-[13px] text-[var(--cs-muted-text)]">
          Connect `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
          `SUPABASE_SERVICE_ROLE_KEY` to list and activate/suspend live studios. No fake studios are shown.
        </CardContent>
      </Card>
    </div>
  );
}
