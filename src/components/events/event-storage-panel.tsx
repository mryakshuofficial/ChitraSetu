"use client";

import React, { useState } from "react";
import { AlertTriangle, Cloud, FolderOpen, HardDrive, Lock, Server, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";
import type { StudioEvent } from "@/lib/events/event-types";
import type { DbStorageProvider } from "@/lib/supabase/database.types";
import { isGoogleOAuthConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

interface EventStoragePanelProps {
  event: StudioEvent;
}

const OPTIONS: Array<{
  id: DbStorageProvider;
  label: string;
  desc: string;
  icon: React.ElementType;
  configured: boolean;
}> = [
  {
    id: "supabase-managed",
    label: "Supabase Managed Storage (Default)",
    desc: "Private bucket with strict per-event prefix isolation and short-lived signed URLs.",
    icon: ShieldCheck,
    configured: true,
  },
  {
    id: "google-drive",
    label: "Google Drive (Independent Folder)",
    desc: "Explicit event-specific Drive folder ID via server-side OAuth.",
    icon: Cloud,
    configured: isGoogleOAuthConfigured(),
  },
  {
    id: "s3-compatible",
    label: "S3-Compatible Bucket",
    desc: "AWS S3, Cloudflare R2, Backblaze B2, or MinIO with event-scoped prefix.",
    icon: HardDrive,
    configured: false,
  },
  {
    id: "custom-server",
    label: "Custom HTTPS Server",
    desc: "Signed multipart/tus upload endpoint with independent credentials.",
    icon: Server,
    configured: false,
  },
  {
    id: "local-folder",
    label: "Connected Local / Desktop Source",
    desc: "User-selected browser folder (manual) or future signed desktop companion.",
    icon: FolderOpen,
    configured: true,
  },
];

export function EventStoragePanel({ event }: EventStoragePanelProps) {
  const { toast } = useToast();
  const [selected, setSelected] = useState<DbStorageProvider>("supabase-managed");
  const [saving, setSaving] = useState(false);
  const supabaseReady = isSupabaseConfigured();
  const safePrefix = `studio/{studio_id}/event/${event.id}`;

  const saveAssignment = async () => {
    if (!supabaseReady) {
      toast({
        variant: "warning",
        title: "Saved locally as preview only",
        description:
          "Connect Supabase credentials in .env.local to persist per-event storage assignments in PostgreSQL.",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${event.id}/storage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: selected, explicitConnectionReuse: false }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Assignment failed", description: json.error });
        return;
      }
      toast({ variant: "success", title: "Event storage updated", description: `Prefix: ${json.objectPrefix}` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="cs-tint-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[var(--cs-text)]">
                Isolated Storage Boundary
              </p>
              <p className="mt-0.5 font-mono text-[12px] text-[var(--cs-muted-text)]">
                {safePrefix}/&#123;originals|previews|thumbnails|exports&#125;/
              </p>
            </div>
          </div>
          <Badge variant={supabaseReady ? "success" : "warning"} dot>
            {supabaseReady ? "DB Enforced" : "Setup Required"}
          </Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={cn(
                "cursor-pointer rounded-[14px] border p-4 text-left transition-all",
                active
                  ? "border-[var(--cs-primary)] bg-[color-mix(in_srgb,var(--cs-primary)_7%,var(--cs-surface))]"
                  : "border-[var(--cs-border)] bg-[var(--cs-surface)] hover:border-[color-mix(in_srgb,var(--cs-primary)_40%,var(--cs-border))]"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="cs-tint-primary flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-[9px]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">{opt.label}</p>
                </div>
                <Badge variant={opt.configured ? "success" : "warning"}>
                  {opt.configured ? "Available" : "Not Configured"}
                </Badge>
              </div>
              <p className="mt-2 text-[12px] leading-5 text-[var(--cs-muted-text)]">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Change Destination Safety</CardTitle>
            <CardDescription>
              Changing an event&apos;s storage provider never silently migrates existing files or shares another event&apos;s credentials.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-0">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
            <AlertTriangle className="h-4 w-4 text-[var(--cs-warning)]" />
            Previous event uploads stay intact until explicitly transferred.
          </span>
          <Button onClick={() => void saveAssignment()} loading={saving}>
            Save Event Storage Assignment
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
