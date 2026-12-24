"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ScanLoaderPhase = "models" | "detecting" | "matching" | "finalizing";

interface SmartFaceScanLoaderProps {
  selfieUrl: string;
  phase: ScanLoaderPhase;
  indexedFaceCount: number;
  eventTitle: string;
}

const PHASES: Array<{ id: ScanLoaderPhase; label: string; progress: number }> = [
  { id: "models", label: "Warming up ChitraSetu AI scanner", progress: 22 },
  { id: "detecting", label: "Mapping your facial landmarks", progress: 52 },
  { id: "matching", label: "Scanning event photos for your face", progress: 82 },
  { id: "finalizing", label: "Unlocking your private gallery", progress: 96 },
];

const FUN_TIPS = [
  "Checking solo portraits, group frames, and candid smiles...",
  "Matching across different lighting, angles, and expressions...",
  "Checking both mirrored and normal selfie angles for higher accuracy...",
  "Filtering strictly to photos that include you — keeping others private.",
];

export function SmartFaceScanLoader({
  selfieUrl,
  phase,
  indexedFaceCount,
  eventTitle,
}: SmartFaceScanLoaderProps) {
  const prefersReduced = useReducedMotion();
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % FUN_TIPS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const currentIdx = Math.max(
    0,
    PHASES.findIndex((p) => p.id === phase)
  );
  const progress = PHASES[currentIdx]?.progress ?? 25;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25, ease: MOTION_EASE }}
      className="flex flex-col items-center px-2 py-4 text-center"
    >
      {/* Radar / Biometric Scan Frame */}
      <div className="relative flex h-[228px] w-[228px] items-center justify-center">
        {/* Soft ambient pulse halo */}
        {!prefersReduced ? (
          <motion.div
            animate={{ scale: [1, 1.09, 1], opacity: [0.35, 0.12, 0.35] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 rounded-full bg-[var(--cs-primary)] blur-xl"
          />
        ) : null}

        {/* Rotating dashed scanner ring */}
        <motion.div
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute inset-1 rounded-full border-2 border-dashed border-[color-mix(in_srgb,var(--cs-primary)_55%,var(--cs-border))]"
        />

        {/* Inner selfie frame */}
        <div className="relative h-[184px] w-[184px] overflow-hidden rounded-[26px] border-2 border-[var(--cs-primary)] bg-[var(--cs-surface-muted)] shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selfieUrl}
            alt="Scanning your selfie"
            className="h-full w-full object-cover"
          />

          {/* Subtle blue tint overlay */}
          <div className="pointer-events-none absolute inset-0 bg-[color-mix(in_srgb,var(--cs-primary)_14%,transparent)]" />

          {/* Sweeping laser scan beam */}
          {!prefersReduced ? (
            <motion.div
              initial={{ top: "-8%" }}
              animate={{ top: ["-8%", "96%", "-8%"] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute right-0 left-0 h-[18px]"
            >
              <div className="h-[2.5px] w-full bg-[var(--cs-primary)] shadow-[0_0_16px_4px_var(--cs-primary)]" />
              <div className="h-3 w-full bg-gradient-to-b from-[color-mix(in_srgb,var(--cs-primary)_42%,transparent)] to-transparent" />
            </motion.div>
          ) : null}

          {/* Corner targeting brackets */}
          <span className="pointer-events-none absolute top-2.5 left-2.5 h-5 w-5 rounded-tl-[6px] border-t-2 border-l-2 border-white/90" />
          <span className="pointer-events-none absolute top-2.5 right-2.5 h-5 w-5 rounded-tr-[6px] border-t-2 border-r-2 border-white/90" />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-5 w-5 rounded-bl-[6px] border-b-2 border-l-2 border-white/90" />
          <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-5 w-5 rounded-br-[6px] border-r-2 border-b-2 border-white/90" />
        </div>
      </div>

      {/* Headline & live tip */}
      <div className="mt-4 space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--cs-primary)_12%,transparent)] px-3 py-1 text-[11.5px] font-semibold text-[var(--cs-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          Finding your photos in {eventTitle}
        </div>
        <div className="h-10 pt-1">
          <AnimatePresence mode="wait">
            <motion.p
              key={tipIndex}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: MOTION_EASE }}
              className="mx-auto max-w-[340px] text-[12.5px] leading-5 text-[var(--cs-muted-text)]"
            >
              {FUN_TIPS[tipIndex]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3 w-full max-w-[340px]">
        <div className="flex items-center justify-between pb-1.5 text-[11.5px] font-medium text-[var(--cs-muted-text)]">
          <span>{indexedFaceCount > 0 ? `${indexedFaceCount} indexed faces` : "Scanning event"}</span>
          <span className="tabular-nums font-semibold text-[var(--cs-primary)]">{progress}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cs-surface-muted)]">
          <motion.div
            initial={{ width: "8%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.55, ease: MOTION_EASE }}
            className="h-full rounded-full bg-[var(--cs-primary)]"
          />
        </div>
      </div>

      {/* Stage checklist */}
      <ul className="mt-5 w-full max-w-[340px] space-y-2 rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5 text-left">
        {PHASES.map((item, idx) => {
          const done = idx < currentIdx;
          const active = idx === currentIdx;
          const label =
            item.id === "matching" && indexedFaceCount > 0
              ? `Scanning ${indexedFaceCount} faces in this event`
              : item.label;
          return (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-2.5 text-[12.5px] transition-colors",
                done
                  ? "font-medium text-[var(--cs-text)]"
                  : active
                    ? "font-semibold text-[var(--cs-primary)]"
                    : "text-[var(--cs-muted-text)]"
              )}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--cs-success)]" />
              ) : active ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--cs-primary)]" />
              ) : (
                <span className="ml-0.5 h-3 w-3 shrink-0 rounded-full border border-[var(--cs-border)]" />
              )}
              <span>{label}</span>
            </li>
          );
        })}
      </ul>

      <p className="mt-3.5 inline-flex items-center gap-1.5 text-[11px] text-[var(--cs-muted-text)]">
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--cs-success)]" />
        Selfie analyzed privately in your browser — never shared with other guests.
      </p>
    </motion.div>
  );
}
