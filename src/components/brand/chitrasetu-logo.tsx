"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/design-tokens";

interface ChitraSetuLogoProps {
  collapsed?: boolean;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Geometric brand mark symbolizing a camera frame joined by a graceful bridge arch ("Setu").
 * Always rendered in English ("ChitraSetu") per user requirement.
 */
export function ChitraSetuLogo({
  collapsed = false,
  showTagline = false,
  size = "md",
  className,
}: ChitraSetuLogoProps) {
  const iconBox = size === "lg" ? "h-10 w-10 rounded-[12px]" : size === "sm" ? "h-8 w-8 rounded-[9px]" : "h-9 w-9 rounded-[10px]";
  const titleSize = size === "lg" ? "text-[20px]" : size === "sm" ? "text-[15px]" : "text-[17px]";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          iconBox,
          "relative flex shrink-0 items-center justify-center bg-[var(--cs-primary)] text-white"
        )}
        style={{
          boxShadow: "0 4px 12px color-mix(in srgb, var(--cs-primary) 28%, transparent)",
        }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(size === "lg" ? "h-5 w-5" : "h-[18px] w-[18px]")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="4" />
          <path d="M6.5 16.5C8.5 11.8 15.5 11.8 17.5 16.5" />
          <circle cx="12" cy="9.5" r="2.2" />
        </svg>
      </div>
      {!collapsed ? (
        <div className="min-w-0 leading-tight">
          <p className={cn(titleSize, "truncate font-semibold tracking-[-0.02em] text-[var(--cs-text)]")}>
            {BRAND.name}
          </p>
          {showTagline ? (
            <p className="truncate text-[11.5px] font-normal text-[var(--cs-muted-text)]">{BRAND.tagline}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
