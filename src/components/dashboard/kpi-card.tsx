"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  HardDrive,
  Images,
  ScanFace,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { staggerItem, MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type KpiIconKey = "events" | "photos" | "faces" | "storage";

const ICON_MAP: Record<KpiIconKey, React.ElementType> = {
  events: CalendarDays,
  photos: Images,
  faces: ScanFace,
  storage: HardDrive,
};

const TINT_MAP: Record<KpiIconKey, string> = {
  events: "cs-tint-primary",
  photos: "cs-tint-success",
  faces: "cs-tint-primary",
  storage: "cs-tint-warning",
};

interface KpiCardProps {
  label: string;
  value: string;
  trend: string;
  icon: KpiIconKey;
  subtitle?: string;
  isPositiveTrend?: boolean;
}

export function KpiCard({
  label,
  value,
  trend,
  icon,
  subtitle,
  isPositiveTrend = true,
}: KpiCardProps) {
  const Icon = ICON_MAP[icon];

  return (
    <motion.div
      variants={staggerItem}
      whileHover={{ y: -2, transition: { duration: 0.2, ease: MOTION_EASE } }}
      className="h-full"
    >
      <Card className="flex h-full flex-col justify-between p-5 transition-shadow duration-200 hover:shadow-[var(--cs-shadow-card-hover)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-[var(--cs-muted-text)]">{label}</p>
            <p className="tabular-nums mt-2 text-[28px] font-semibold leading-none tracking-[-0.025em] text-[var(--cs-text)]">
              {value}
            </p>
          </div>
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]",
              TINT_MAP[icon]
            )}
          >
            <Icon className="h-[19px] w-[19px]" strokeWidth={1.85} aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          <span
            className={cn(
              "tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium",
              isPositiveTrend ? "cs-tint-success" : "cs-tint-muted"
            )}
          >
            {isPositiveTrend ? (
              <TrendingUp className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
            ) : null}
            {trend}
          </span>
          {subtitle ? (
            <span className="truncate text-[12px] text-[var(--cs-muted-text)]">{subtitle}</span>
          ) : null}
        </div>
      </Card>
    </motion.div>
  );
}
