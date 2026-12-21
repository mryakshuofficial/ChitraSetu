"use client";

import React from "react";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminEventsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Platform Events
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Read-only platform-wide event metadata (private original media remains isolated per event).
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <CalendarDays className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>All Studio Events</CardTitle>
              <CardDescription>Backed by `public.events`</CardDescription>
            </div>
          </div>
          <Badge variant="warning">Awaiting Supabase Env</Badge>
        </CardHeader>
        <CardContent className="text-[13px] text-[var(--cs-muted-text)]">
          Connect Supabase credentials to inspect event counts, statuses, and storage usage across all studios.
        </CardContent>
      </Card>
    </div>
  );
}
