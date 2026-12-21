"use client";

import React from "react";
import { motion } from "framer-motion";
import { Mail, Shield, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { DEMO_TEAM } from "@/lib/demo-data";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { getInitials } from "@/lib/utils";

export default function TeamPage() {
  const { toast } = useToast();

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            Team
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Photographers, editors, and assistants in your studio workspace (demo).
          </p>
        </div>
        <Button
          onClick={() =>
            toast({
              variant: "info",
              title: "Invite flow coming soon",
              description: "Team invitations require the Supabase backend in a later prompt.",
            })
          }
        >
          <UserPlus className="h-4 w-4" />
          Invite Member
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {DEMO_TEAM.map((member) => (
          <motion.div key={member.id} variants={staggerItem}>
            <Card className="flex items-start justify-between gap-4 p-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="cs-tint-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold">
                  {getInitials(member.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-[14.5px] font-semibold text-[var(--cs-text)]">
                      {member.name}
                    </h3>
                    <Badge variant={member.status === "Active" ? "success" : "warning"} dot>
                      {member.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
                    <Shield className="h-3.5 w-3.5" />
                    {member.role}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-[var(--cs-muted-text)]">
                    <Mail className="h-3.5 w-3.5" />
                    {member.email}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular-nums text-[15px] font-semibold text-[var(--cs-text)]">
                  {member.eventsAssigned}
                </p>
                <p className="text-[11px] text-[var(--cs-muted-text)]">events</p>
                <p className="mt-1.5 text-[11px] text-[var(--cs-muted-text)]">{member.lastActive}</p>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
