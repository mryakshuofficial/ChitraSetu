"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { popoverVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface DropdownPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactNode;
  align?: "left" | "right";
  className?: string;
  children: React.ReactNode;
}

export function DropdownPopover({
  open,
  onOpenChange,
  trigger,
  align = "right",
  className,
  children,
}: DropdownPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={containerRef} className="relative">
      {trigger}
      <AnimatePresence>
        {open ? (
          <motion.div
            variants={popoverVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className={cn(
              "absolute top-full z-[60] mt-2 overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-text)]",
              align === "right" ? "right-0" : "left-0",
              className
            )}
            style={{ boxShadow: "var(--cs-shadow-popover)" }}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
