"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MOTION_EASE, staggerItem } from "@/lib/motion";
import { cn, formatNumber } from "@/lib/utils";

export interface UploadSeriesPoint {
  label: string;
  uploads: number;
  indexed: number;
}

type RangeKey = "7D" | "30D" | "90D";
const RANGES: RangeKey[] = ["7D", "30D", "90D"];

interface TooltipPayloadEntry {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3.5 py-2.5 text-[12px]"
      style={{ boxShadow: "var(--cs-shadow-popover)" }}
    >
      <p className="mb-1.5 font-semibold text-[var(--cs-text)]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              {entry.dataKey === "uploads" ? "Photos Uploaded" : "Faces Indexed"}
            </span>
            <span className="tabular-nums font-semibold text-[var(--cs-text)]">
              {formatNumber(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function UploadActivityChart({ data = [] }: { data?: UploadSeriesPoint[] }) {
  const [range, setRange] = useState<RangeKey>("30D");

  return (
    <motion.div variants={staggerItem} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader>
          <div>
            <CardTitle>Photo Upload Activity</CardTitle>
            <CardDescription>Uploaded originals compared with demo indexed faces</CardDescription>
          </div>
          <div
            role="tablist"
            aria-label="Upload activity timeframe"
            className="inline-flex items-center gap-0.5 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-0.5"
          >
            {RANGES.map((item) => {
              const active = range === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRange(item)}
                  className={cn(
                    "relative cursor-pointer rounded-[8px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                    active ? "text-[var(--cs-text)]" : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="upload-range-pill"
                      transition={{ duration: 0.2, ease: MOTION_EASE }}
                      className="absolute inset-0 rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-surface)]"
                      style={{ boxShadow: "var(--cs-shadow-card)" }}
                    />
                  ) : null}
                  <span className="relative z-10">{item}</span>
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col pt-1">
          <div className="mb-3 flex flex-wrap items-center gap-4 text-[12px]">
            <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--cs-chart-1)]" aria-hidden="true" />
              Photos Uploaded
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--cs-muted-text)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--cs-chart-2)]" aria-hidden="true" />
              Faces Indexed (Demo)
            </span>
          </div>

          <div className="h-[268px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="csUploadsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--cs-chart-1)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--cs-chart-1)" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="csIndexedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--cs-chart-2)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--cs-chart-2)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--cs-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="uploads"
                  stroke="var(--cs-chart-1)"
                  strokeWidth={2.2}
                  fill="url(#csUploadsFill)"
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--cs-surface)" }}
                  animationDuration={750}
                />
                <Area
                  type="monotone"
                  dataKey="indexed"
                  stroke="var(--cs-chart-2)"
                  strokeWidth={2}
                  fill="url(#csIndexedFill)"
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--cs-surface)" }}
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
