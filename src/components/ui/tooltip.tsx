"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface TooltipProps {
  label: string;
  enabled?: boolean;
  side?: "right" | "bottom" | "top";
  className?: string;
  children: React.ReactNode;
}

/**
 * Portal-based tooltip so collapsed sidebar labels never get clipped by scroll containers.
 */
export function Tooltip({ label, enabled = true, side = "right", className, children }: TooltipProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (side === "right") {
      setCoords({ top: rect.top + rect.height / 2, left: rect.right + 12 });
    } else if (side === "top") {
      setCoords({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    } else {
      setCoords({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
    }
  }, [side]);

  const show = () => {
    if (!enabled) return;
    updatePosition();
    setOpen(true);
  };

  const hide = () => setOpen(false);

  const transformStyle =
    side === "right"
      ? "translateY(-50%)"
      : side === "top"
        ? "translate(-50%, -100%)"
        : "translateX(-50%)";

  return (
    <div
      ref={triggerRef}
      className={cn("relative flex items-center", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {mounted && enabled
        ? createPortal(
            <AnimatePresence>
              {open && coords ? (
                <motion.span
                  role="tooltip"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: MOTION_EASE }}
                  className="pointer-events-none fixed z-[100] whitespace-nowrap rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-text)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--cs-surface)]"
                  style={{
                    top: coords.top,
                    left: coords.left,
                    transform: transformStyle,
                    boxShadow: "var(--cs-shadow-popover)",
                  }}
                >
                  {label}
                </motion.span>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </div>
  );
}
