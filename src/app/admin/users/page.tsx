"use client";

import React from "react";
import { Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Users &amp; Platform Roles
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Platform role elevation is protected by a PostgreSQL trigger blocking non-service-role changes.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Registered Accounts</CardTitle>
              <CardDescription>Backed by `public.profiles` and Supabase Auth</CardDescription>
            </div>
          </div>
          <Badge variant="warning">Awaiting Supabase Env</Badge>
        </CardHeader>
        <CardContent className="text-[13px] text-[var(--cs-muted-text)]">
          Once Supabase is linked and `npm run bootstrap:super-admin` runs, `mr.yakshu.official@gmail.com`
          and all registered studio members will load here directly from PostgreSQL.
        </CardContent>
      </Card>
    </div>
  );
}
