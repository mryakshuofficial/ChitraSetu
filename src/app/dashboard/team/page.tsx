"use client";

import React from "react";
import { Mail, Shield } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LOCAL_SEED_TEAM } from "@/lib/local-db";
import { getInitials } from "@/lib/utils";

export default function TeamPage() {
  const members = isSupabaseConfigured() ? [] : LOCAL_SEED_TEAM;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">Team</h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Invite photographers, editors, and assistants with role-based permissions.
        </p>
      </div>

      {members.length === 0 ? (
        <Card className="p-10 text-center text-[13px] text-[var(--cs-muted-text)]">
          No team members yet.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {members.map((member) => (
            <Card key={member.id} className="flex items-start justify-between gap-4 p-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="cs-tint-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold">
                  {getInitials(member.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-[14.5px] font-semibold text-[var(--cs-text)]">{member.name}</h3>
                    <Badge variant={member.status === "Active" ? "success" : "warning"} dot>{member.status}</Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]"><Shield className="h-3.5 w-3.5" /> {member.role}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-[var(--cs-muted-text)]"><Mail className="h-3.5 w-3.5" /> {member.email}</p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular-nums text-[15px] font-semibold text-[var(--cs-text)]">{member.eventsAssigned}</p>
                <p className="text-[11px] text-[var(--cs-muted-text)]">events</p>
                <p className="mt-1.5 text-[11px] text-[var(--cs-muted-text)]">{member.lastActive}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
