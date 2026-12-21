"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOTION_EASE } from "@/lib/motion";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[13.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-primary)] disabled:pointer-events-none disabled:opacity-55",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--cs-primary)] text-white hover:bg-[var(--cs-primary-hover)] shadow-[0_1px_2px_rgba(23,32,51,0.08)]",
        secondary:
          "border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-text)] hover:bg-[var(--cs-surface-muted)]",
        ghost:
          "bg-transparent text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-text)]",
        destructive:
          "bg-[var(--cs-danger)] text-white hover:opacity-92",
      },
      size: {
        sm: "h-8 px-3 text-[12.5px]",
        md: "h-10 px-4",
        lg: "h-11 px-5 text-[14px]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "children">,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  children?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading = false, disabled, children, type = "button", ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        whileHover={disabled || loading ? undefined : { scale: 1.01 }}
        whileTap={disabled || loading ? undefined : { scale: 0.975 }}
        transition={{ duration: 0.14, ease: MOTION_EASE }}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
