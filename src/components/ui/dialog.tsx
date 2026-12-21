"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { backdropVariants, modalVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  maxWidthClass = "max-w-[540px]",
  children,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cs-dialog-title"
        >
          <motion.div
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => onOpenChange(false)}
            className="absolute inset-0 bg-[color-mix(in_srgb,#101522_52%,transparent)] backdrop-blur-[2px]"
          />
          <motion.div
            variants={modalVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              "relative z-10 w-full overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-text)]",
              maxWidthClass
            )}
            style={{ boxShadow: "var(--cs-shadow-modal)" }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--cs-border)] px-5 py-4">
              <div className="min-w-0">
                <h2
                  id="cs-dialog-title"
                  className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--cs-text)]"
                >
                  {title}
                </h2>
                {description ? (
                  <p className="mt-0.5 text-[12.5px] text-[var(--cs-muted-text)]">{description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close dialog"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <div className="max-h-[78vh] overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
