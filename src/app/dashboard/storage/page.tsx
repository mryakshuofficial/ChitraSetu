"use client";

import React from "react";
import { motion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StorageOverviewPanel } from "@/components/dashboard/storage-overview-panel";
import { StorageSourcesManager } from "@/components/storage/storage-sources-manager";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { STORAGE_BREAKDOWN, STORAGE_QUOTA } from "@/lib/demo-data";
import { staggerContainer, staggerItem } from "@/lib/motion";

export default function StoragePage() {
  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Storage Sources & Quota
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Connect local folders or prepare cloud storage adapters. Demo dashboard quota remains{" "}
          {STORAGE_QUOTA.usedGb} GB of {STORAGE_QUOTA.totalGb} GB.
        </p>
      </div>

      {/* Phase 2B Provider Manager */}
      <StorageSourcesManager />

      {/* Phase 1 Storage Overview & Breakdown Chart */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <StorageOverviewPanel />
        </div>
        <motion.div variants={staggerItem} className="xl:col-span-7">
          <Card className="h-full">
            <CardHeader>
              <div>
                <CardTitle>Usage by Asset Category (Demo)</CardTitle>
                <CardDescription>Representative studio breakdown from Phase 1 design data</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={STORAGE_BREAKDOWN} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid stroke="var(--cs-border)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--cs-muted-text)", fontSize: 11.5 }}
                      tickFormatter={(val: string) => val.split(" ")[0]}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--cs-muted-text)", fontSize: 12 }}
                      tickFormatter={(v) => `${v} GB`}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--cs-surface-muted)" }}
                      contentStyle={{
                        backgroundColor: "var(--cs-surface)",
                        borderColor: "var(--cs-border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="usedGb" radius={[8, 8, 0, 0]} maxBarSize={56}>
                      {STORAGE_BREAKDOWN.map((item) => (
                        <Cell key={item.id} fill={item.colorVar} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
