"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function EventDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto max-w-[520px] p-8 text-center">
      <div className="cs-tint-danger mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-[19px] font-semibold text-[var(--cs-text)]">Could not load event</h2>
      <p className="mt-1.5 text-[13px] text-[var(--cs-muted-text)]">
        {error.message || "An unexpected error occurred while loading this event workspace."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Button onClick={reset}>
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
        <Link href="/dashboard/events">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to Events
          </Button>
        </Link>
      </div>
    </Card>
  );
}
