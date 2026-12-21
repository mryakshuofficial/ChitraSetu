"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

interface SmartImageProps {
  src: string;
  alt: string;
  source?: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  aspectClassName?: string;
  priority?: boolean;
}

/**
 * Reusable image wrapper for demo manifest URLs with a graceful onError fallback.
 * Also handles already-cached / SSR-hydrated images where onLoad may fire before hydration.
 */
export function SmartImage({
  src,
  alt,
  source,
  className,
  imgClassName,
  fallbackLabel,
  aspectClassName = "aspect-[3/2]",
  priority = false,
}: SmartImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setLoaded(true);
      } else {
        setFailed(true);
        setLoaded(true);
      }
    }
  }, [src]);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[var(--cs-surface-muted)]",
        aspectClassName,
        className
      )}
    >
      {!failed ? (
        <>
          {!loaded ? <div className="cs-skeleton absolute inset-0" aria-hidden="true" /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => {
              setFailed(true);
              setLoaded(true);
            }}
            className={cn(
              "h-full w-full object-cover object-center transition-all duration-500 ease-out",
              loaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.02]",
              imgClassName
            )}
          />
        </>
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in srgb, var(--cs-primary) 12%, var(--cs-surface-muted)) 0%, var(--cs-surface-muted) 100%)",
          }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)]">
            <Camera className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="line-clamp-2 max-w-[200px] text-[12px] font-medium text-[var(--cs-text)]">
            {fallbackLabel ?? alt}
          </p>
          {source ? (
            <p className="text-[11px] text-[var(--cs-muted-text)]">Preview unavailable ({source})</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
