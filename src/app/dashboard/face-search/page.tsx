"use client";

import React from "react";
import { motion } from "framer-motion";
import { Camera, QrCode, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { staggerContainer, staggerItem } from "@/lib/motion";

export default function FaceSearchPage() {
  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
            AI Face Search
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Preview placeholder for the guest QR selfie-matching experience.
          </p>
        </div>
        <Badge variant="warning" dot>
          Not active in Prompt 1
        </Badge>
      </div>

      <motion.div variants={staggerItem}>
        <Card className="p-6 sm:p-8">
          <div className="mx-auto max-w-[560px] text-center">
            <div className="cs-tint-primary mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[14px]">
              <ScanFace className="h-7 w-7" strokeWidth={1.8} />
            </div>
            <h3 className="text-[20px] font-semibold text-[var(--cs-text)]">
              Face recognition is intentionally deferred
            </h3>
            <p className="mt-2 text-[13.5px] leading-6 text-[var(--cs-muted-text)]">
              No real face detection or biometric matching runs in this frontend foundation. The
              guest selfie consent flow and backend indexing architecture will be integrated in
              subsequent prompts.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                icon: QrCode,
                title: "1. Event QR Scan",
                desc: "Guests scan an event-specific QR code on mobile with no account required.",
              },
              {
                icon: ShieldCheck,
                title: "2. Explicit Consent",
                desc: "Clear camera permission and selfie consent prompt shown before capture.",
              },
              {
                icon: Camera,
                title: "3. Matched Gallery",
                desc: "Personalized gallery returning only the guest's relevant event memories.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.title} className="bg-[var(--cs-surface-muted)] p-4 shadow-none">
                  <CardHeader className="p-0 pb-2">
                    <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
                      <Icon className="h-4 w-4" strokeWidth={1.9} />
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <CardTitle className="text-[14px]">{step.title}</CardTitle>
                    <CardDescription className="mt-1">{step.desc}</CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-4 py-2.5 text-[12px] text-[var(--cs-muted-text)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--cs-warning)]" />
            All face-index counts displayed on Overview (32,840) are static demo metrics from design-system.json.
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
