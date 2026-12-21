"use client";

import React from "react";
import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PhotoLibraryBrowser } from "@/components/photos/photo-library-browser";
import { IMAGE_MANIFEST_NOTICE } from "@/lib/image-manifest";
import { staggerContainer } from "@/lib/motion";

export default function LibraryPage() {
  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Photo Library
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Browse event photos, pick local folders, inspect duplicates, and manage bulk album selections.
        </p>
      </div>

      <PhotoLibraryBrowser />

      <Card className="flex items-start gap-3 border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_8%,var(--cs-surface))] p-4 text-[12px]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
        <p className="leading-5 text-[var(--cs-muted-text)]">{IMAGE_MANIFEST_NOTICE}</p>
      </Card>
    </motion.div>
  );
}
