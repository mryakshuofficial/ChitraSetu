"use client";

import React from "react";
import Link from "next/link";
import { BookImage } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/providers/workspace-provider";

export default function AlbumsPage() {
  const { events } = useWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
          Album Selection
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
          Client print-proofing queues and approved favorites across your events.
        </p>
      </div>

      {events.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <div className="cs-tint-primary mb-3 flex h-12 w-12 items-center justify-center rounded-full">
            <BookImage className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <h3 className="text-[16px] font-semibold text-[var(--cs-text)]">No album selections yet</h3>
          <p className="mt-1 max-w-[380px] text-[13px] text-[var(--cs-muted-text)]">
            Create an event and upload photos to start collecting client album approvals.
          </p>
          <Link href="/dashboard/events" className="mt-4">
            <Button size="sm">Go to Events</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <Card key={ev.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--cs-text)]">{ev.title}</h3>
                <p className="text-[12px] text-[var(--cs-muted-text)]">{ev.clientNames}</p>
              </div>
              <Link href={`/dashboard/events/${ev.id}?tab=album`}>
                <Button variant="secondary" size="sm">Open</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
