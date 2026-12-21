"use client";

import React from "react";
import { motion } from "framer-motion";
import { BookImage, CheckCircle2, Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import { DEMO_EVENTS } from "@/lib/demo-data";
import { staggerContainer, staggerItem } from "@/lib/motion";

export default function AlbumsPage() {
  const albums = DEMO_EVENTS.slice(0, 4).map((ev, i) => ({
    ...ev,
    selectedCount: [84, 62, 40, 120][i],
    targetCount: [100, 80, 60, 120][i],
    albumState: i === 3 ? "Approved" : "In Review",
  }));

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Album Selection
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Client print-proofing queues and favorite shortlists (demo data).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {albums.map((album) => {
          const pct = Math.round((album.selectedCount / album.targetCount) * 100);
          return (
            <motion.div key={album.id} variants={staggerItem}>
              <Card className="overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <SmartImage
                      src={album.coverImage.url}
                      alt={album.coverImage.alt}
                      source={album.coverImage.source}
                      fallbackLabel={album.title}
                      aspectClassName="h-full aspect-[4/3] sm:aspect-auto"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-4 sm:col-span-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={album.albumState === "Approved" ? "success" : "warning"} dot>
                          {album.albumState}
                        </Badge>
                        <BookImage className="h-4 w-4 text-[var(--cs-muted-text)]" />
                      </div>
                      <h3 className="mt-2.5 text-[15px] font-semibold text-[var(--cs-text)]">
                        {album.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[var(--cs-muted-text)]">{album.clientName}</p>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-[12px]">
                        <span className="inline-flex items-center gap-1 text-[var(--cs-muted-text)]">
                          {album.albumState === "Approved" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cs-success)]" />
                          ) : (
                            <Heart className="h-3.5 w-3.5 text-[var(--cs-primary)]" />
                          )}
                          Favorites selected
                        </span>
                        <span className="tabular-nums font-semibold text-[var(--cs-text)]">
                          {album.selectedCount} / {album.targetCount}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cs-surface-muted)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              album.albumState === "Approved" ? "var(--cs-success)" : "var(--cs-primary)",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
