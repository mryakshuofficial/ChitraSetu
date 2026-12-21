"use client";

import React from "react";
import { motion } from "framer-motion";
import { Mail, MapPin, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDashboardShell } from "@/components/layout/dashboard-shell";
import { DEMO_CLIENTS } from "@/lib/demo-data";
import { staggerContainer, staggerItem } from "@/lib/motion";
import { formatNumber, getInitials } from "@/lib/utils";

const STATUS_BADGE = {
  Active: "success",
  Upcoming: "primary",
  Completed: "neutral",
} as const;

export default function ClientsPage() {
  const { searchQuery } = useDashboardShell();
  const q = searchQuery.trim().toLowerCase();
  const clients = q
    ? DEMO_CLIENTS.filter((c) => `${c.name} ${c.city} ${c.email}`.toLowerCase().includes(q))
    : DEMO_CLIENTS;

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Clients
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Families and organizations across your studio workspaces (demo directory).
        </p>
      </div>

      <motion.div variants={staggerItem}>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--cs-border)] bg-[var(--cs-surface-muted)] text-[11.5px] font-medium uppercase tracking-[0.04em] text-[var(--cs-muted-text)]">
                    <th className="py-3 pr-3 pl-5">Client</th>
                    <th className="px-3 py-3">Contact</th>
                    <th className="px-3 py-3">City</th>
                    <th className="px-3 py-3 text-right">Events</th>
                    <th className="px-3 py-3 text-right">Photos</th>
                    <th className="px-3 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)]">
                  {clients.map((client) => (
                    <tr key={client.id} className="text-[13px] transition-colors hover:bg-[var(--cs-surface-muted)]">
                      <td className="py-3.5 pr-3 pl-5">
                        <div className="flex items-center gap-3">
                          <div className="cs-tint-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold">
                            {getInitials(client.name)}
                          </div>
                          <div>
                            <p className="font-medium text-[var(--cs-text)]">{client.name}</p>
                            <p className="text-[11.5px] text-[var(--cs-muted-text)]">
                              Last event: {client.lastEventDate}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-[var(--cs-muted-text)]">
                        <p className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5" />
                          {client.email}
                        </p>
                        <p className="tabular-nums mt-0.5 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5" />
                          {client.phone}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-[var(--cs-muted-text)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {client.city}
                        </span>
                      </td>
                      <td className="tabular-nums px-3 py-3.5 text-right font-medium text-[var(--cs-text)]">
                        {client.eventsCount}
                      </td>
                      <td className="tabular-nums px-3 py-3.5 text-right font-medium text-[var(--cs-text)]">
                        {formatNumber(client.totalPhotos)}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge variant={STATUS_BADGE[client.status]} dot>
                          {client.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
