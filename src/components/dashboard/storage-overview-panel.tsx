"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, HardDrive } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { STORAGE_BREAKDOWN, STORAGE_QUOTA } from "@/lib/demo-data";
import { MOTION_EASE, staggerItem } from "@/lib/motion";

export function StorageOverviewPanel() {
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
              <CardDescription className="truncate">Studio cloud quota (demo)</CardDescription>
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

        <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-1">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <p className="tabular-nums text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                {STORAGE_QUOTA.usedGb} GB{" "}
                <span className="text-[13px] font-normal text-[var(--cs-muted-text)]">
                  of {STORAGE_QUOTA.totalGb} GB used
                </span>
              </p>
              <span className="tabular-nums text-[12.5px] font-semibold text-[var(--cs-primary)]">
                {STORAGE_QUOTA.usedPercent}%
              </span>
            </div>

            {/* Segmented animated bar */}
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--cs-surface-muted)]"
              role="progressbar"
              aria-valuenow={STORAGE_QUOTA.usedGb}
              aria-valuemin={0}
              aria-valuemax={STORAGE_QUOTA.totalGb}
              aria-label="Workspace storage usage"
            >
              {STORAGE_BREAKDOWN.map((seg, i) => {
                const widthPercent = (seg.usedGb / STORAGE_QUOTA.totalGb) * 100;
                return (
                  <motion.div
                    key={seg.id}
                    initial={{ width: 0 }}
                    animate={{ width: `${widthPercent}%` }}
                    transition={{ duration: 0.7, delay: 0.08 * i, ease: MOTION_EASE }}
                    className="h-full border-r border-[var(--cs-surface)] last:border-r-0"
                    style={{ backgroundColor: seg.colorVar }}
                    title={`${seg.label}: ${seg.usedGb} GB`}
                  />
                );
              })}
            </div>
            <p className="tabular-nums mt-2 text-[12px] text-[var(--cs-muted-text)]">
              {STORAGE_QUOTA.availableGb} GB available across current plan
            </p>
          </div>

          <ul className="space-y-2.5">
            {STORAGE_BREAKDOWN.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-[12.5px]">
                <span className="flex min-w-0 items-center gap-2 text-[var(--cs-text)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.colorVar }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="tabular-nums shrink-0 font-medium text-[var(--cs-text)]">
                  {item.usedGb} GB
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
}
