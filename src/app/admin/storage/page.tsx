"use client";

import React from "react";
import { HardDrive } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminStoragePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Platform Storage Usage
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Aggregated usage across private bucket `chitrasetu-events` and external provider assignments.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-warning flex h-9 w-9 items-center justify-center rounded-[10px]">
              <HardDrive className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Managed Bucket &amp; Event Isolation</CardTitle>
              <CardDescription>Path rule: studio/&#123;studio_id&#125;/event/&#123;event_id&#125;/...</CardDescription>
            </div>
          </div>
          <Badge variant="warning">Awaiting Supabase Env</Badge>
        </CardHeader>
        <CardContent className="text-[13px] text-[var(--cs-muted-text)]">
          Live capacity totals appear once Supabase Storage and PostgreSQL are connected. No fake usage numbers are shown.
        </CardContent>
      </Card>
    </div>
  );
}
