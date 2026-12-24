"use client";

import React from "react";
import { motion } from "framer-motion";
import { StorageSourcesManager } from "@/components/storage/storage-sources-manager";
import { staggerContainer } from "@/lib/motion";

export default function StoragePage() {
  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Storage Sources
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Configure independent storage destinations for each event workspace.
        </p>
      </div>

      <StorageSourcesManager />
    </motion.div>
  );
}
