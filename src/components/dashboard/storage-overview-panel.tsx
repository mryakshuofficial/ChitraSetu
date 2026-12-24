"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, HardDrive } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/storage/storage-adapters";
import { staggerItem } from "@/lib/motion";

export interface StorageOverviewProps {
  usedBytes?: number;
  quotaBytes?: number;
}

export function StorageOverviewPanel({ usedBytes = 0, quotaBytes = 0 }: StorageOverviewProps) {
  const usedPercent = quotaBytes > 0 ? Math.min(100, (usedBytes / quotaBytes) * 100) : 0;

  return (
    <motion.div variants={staggerItem} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader className="flex-nowrap items-center">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="cs-tint-warning flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-[10px]">
              <HardDrive className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate">Storage Overview</CardTitle>
              <CardDescription className="truncate">Actual workspace usage</CardDescription>
            </div>
          </div>
          <Link
            href="/dashboard/storage"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12.5px] font-medium text-[var(--cs-primary)] transition-opacity hover:opacity-80"
          >
            Manage
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-center gap-3 pt-1">
          <div className="flex items-baseline justify-between">
            <p className="tabular-nums text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
              {formatBytes(usedBytes)}{" "}
              <span className="text-[13px] font-normal text-[var(--cs-muted-text)]">
                {quotaBytes > 0 ? `of ${formatBytes(quotaBytes)}` : "used"}
              </span>
            </p>
            <span className="tabular-nums text-[12.5px] font-semibold text-[var(--cs-primary)]">
              {usedPercent.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--cs-surface-muted)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${usedPercent}%`, backgroundColor: "var(--cs-primary)" }}
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
