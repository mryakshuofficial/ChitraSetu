"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { staggerItem } from "@/lib/motion";

export interface CategorySlice {
  name: string;
  count: number;
  percentage: number;
  colorVar: string;
}

interface PieTooltipEntry {
  name?: string;
  value?: number;
  payload?: { count: number; percentage: number; colorVar: string };
}

function CustomDonutTooltip({ active, payload }: { active?: boolean; payload?: PieTooltipEntry[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div
      className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 py-2 text-[12px]"
      style={{ boxShadow: "var(--cs-shadow-popover)" }}
    >
      <p className="font-semibold text-[var(--cs-text)]">{item.name}</p>
      <p className="tabular-nums mt-0.5 text-[var(--cs-muted-text)]">
        {item.payload?.count} events ({item.payload?.percentage}%)
      </p>
    </div>
  );
}

export function EventsCategoryChart({ data = [] }: { data?: CategorySlice[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const totalEvents = data.reduce((sum, item) => sum + item.count, 0);
  const focused = activeIndex !== null ? data[activeIndex] : null;

  return (
    <motion.div variants={staggerItem} className="h-full">
      <Card className="flex h-full flex-col">
        <CardHeader>
          <div>
            <CardTitle>Events by Category</CardTitle>
            <CardDescription>Distribution across {totalEvents} studio events</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
          <div className="relative mx-auto h-[200px] w-full max-w-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={2.5}
                  stroke="var(--cs-surface)"
                  strokeWidth={2}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  animationDuration={800}
                >
                  {data.map((slice, index) => (
                    <Cell
                      key={slice.name}
                      fill={slice.colorVar}
                      opacity={activeIndex === null || activeIndex === index ? 1 : 0.42}
                      style={{ cursor: "pointer", transition: "opacity 180ms ease" }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomDonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="tabular-nums text-[26px] font-semibold leading-none tracking-[-0.025em] text-[var(--cs-text)]">
                {focused ? focused.count : totalEvents}
              </span>
              <span className="mt-1 max-w-[100px] truncate text-[11.5px] font-medium text-[var(--cs-muted-text)]">
                {focused ? focused.name : "Total Events"}
              </span>
            </div>
          </div>

          <ul className="space-y-2">
            {data.map((slice, index) => {
              const isFocused = activeIndex === index;
              return (
                <li key={slice.name}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(index)}
                    onBlur={() => setActiveIndex(null)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-2 py-1 text-[12.5px] transition-colors ${
                      isFocused ? "bg-[var(--cs-surface-muted)]" : "hover:bg-[var(--cs-surface-muted)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[var(--cs-text)]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: slice.colorVar }}
                        aria-hidden="true"
                      />
                      <span>{slice.name}</span>
                    </span>
                    <span className="tabular-nums flex items-center gap-2">
                      <span className="font-medium text-[var(--cs-text)]">{slice.count}</span>
                      <span className="w-9 text-right text-[11.5px] text-[var(--cs-muted-text)]">
                        {slice.percentage}%
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
}
