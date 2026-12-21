"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { backdropVariants, MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  title?: string;
  description?: string;
  widthClass?: string;
  hideHeader?: boolean;
  children: React.ReactNode;
}

export function Drawer({
  open,
  onOpenChange,
  side = "right",
  title,
  description,
  widthClass = "w-full max-w-[440px]",
  hideHeader = false,
  children,
}: DrawerProps) {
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

  const offscreenX = side === "left" ? "-100%" : "100%";

  return (
    <AnimatePresence>
      {open ? (
        <div
          className={cn(
            "fixed inset-0 z-[75] flex",
            side === "left" ? "justify-start" : "justify-end"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Panel"}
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
            initial={{ x: offscreenX }}
            animate={{ x: 0 }}
            exit={{ x: offscreenX }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
            className={cn(
              "relative z-10 flex h-full flex-col border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-text)]",
              side === "left" ? "border-r" : "border-l",
              widthClass
            )}
            style={{ boxShadow: "var(--cs-shadow-modal)" }}
          >
            {!hideHeader ? (
              <div className="flex items-start justify-between gap-3 border-b border-[var(--cs-border)] px-5 py-4">
                <div className="min-w-0">
                  {title ? (
                    <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[var(--cs-text)]">
                      {title}
                    </h2>
                  ) : null}
                  {description ? (
                    <p className="mt-0.5 text-[12.5px] text-[var(--cs-muted-text)]">{description}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close panel"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--cs-muted-text)] transition-colors hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            ) : null}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
