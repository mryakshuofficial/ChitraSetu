"use client";

import React, { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { DropdownPopover } from "@/components/ui/dropdown-menu";
import { COUNTRY_CODES } from "@/lib/auth/auth-service";
import type { CountryCodeOption } from "@/lib/auth/auth-types";
import { cn } from "@/lib/utils";

interface CountrySelectProps {
  value: CountryCodeOption;
  onChange: (country: CountryCodeOption) => void;
  disabled?: boolean;
}

export function CountrySelect({ value, onChange, disabled = false }: CountrySelectProps) {
  const [open, setOpen] = useState(false);

  return (
    <DropdownPopover
      open={open}
      onOpenChange={setOpen}
      align="left"
      className="w-[228px] p-1.5"
      trigger={
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Selected country code ${value.label} ${value.code}`}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] font-medium text-[var(--cs-text)] transition-colors hover:bg-[var(--cs-surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="text-[11px] font-semibold tracking-wide text-[var(--cs-muted-text)]">{value.iso}</span>
          <span className="tabular-nums">{value.code}</span>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--cs-muted-text)]" strokeWidth={2} />
        </button>
      }
    >
      <ul role="listbox" aria-label="Country dial codes" className="max-h-[240px] overflow-y-auto">
        {COUNTRY_CODES.map((country) => {
          const selected = country.code === value.code;
          return (
            <li key={country.iso}>
              <button
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(country);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-[13px] transition-colors",
                  selected
                    ? "cs-tint-primary font-medium"
                    : "text-[var(--cs-text)] hover:bg-[var(--cs-surface-muted)]"
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="w-6 text-[11px] font-semibold text-[var(--cs-muted-text)]">{country.iso}</span>
                  <span>{country.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="tabular-nums text-[12px] text-[var(--cs-muted-text)]">{country.code}</span>
                  {selected ? <Check className="h-3.5 w-3.5" strokeWidth={2.2} /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </DropdownPopover>
  );
}
