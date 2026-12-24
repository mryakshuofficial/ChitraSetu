"use client";

import React from "react";
import { motion } from "framer-motion";
import { BookImage, QrCode, ScanFace, Upload, UserPlus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActivityItem } from "@/lib/demo-data";
import { staggerItem } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ACTIVITY_ICON: Record<ActivityItem["type"], { icon: React.ElementType; tint: string }> = {
  upload: { icon: Upload, tint: "cs-tint-primary" },
  indexing: { icon: ScanFace, tint: "cs-tint-success" },
  qr: { icon: QrCode, tint: "cs-tint-warning" },
  album: { icon: BookImage, tint: "cs-tint-primary" },
  team: { icon: UserPlus, tint: "cs-tint-muted" },
};

export function RecentActivityPanel({ items = [] }: { items?: ActivityItem[] }) {
  return (
    <motion.div variants={staggerItem} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader>
          <div>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Verified activity from your workspace</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex-1 pt-1">
          {items.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[var(--cs-muted-text)]">
              No activity recorded yet.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {items.map((item) => {
                const cfg = ACTIVITY_ICON[item.type];
                const Icon = cfg.icon;
                return (
                  <li key={item.id} className="flex items-start gap-3">
                    <div
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]",
                        cfg.tint
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[13px] font-medium text-[var(--cs-text)]">{item.title}</p>
                        <span className="shrink-0 text-[11px] text-[var(--cs-muted-text)]">{item.timestamp}</span>
                      </div>
                      <p className="mt-0.5 text-[12px] leading-4 text-[var(--cs-muted-text)]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
