import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error = false, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "h-10 w-full rounded-[10px] border bg-[var(--cs-surface)] px-3.5 text-[13.5px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--cs-primary)_26%,transparent)] disabled:cursor-not-allowed disabled:opacity-60",
          error
            ? "border-[var(--cs-danger)] focus-visible:border-[var(--cs-danger)]"
            : "border-[var(--cs-border)] focus-visible:border-[var(--cs-primary)]",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
