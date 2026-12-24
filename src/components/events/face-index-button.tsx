"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, ScanFace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import type { PhotoItem } from "@/lib/events/event-types";
import { FACE_MODEL_VERSION } from "@/lib/face/face-math";

interface FaceIndexButtonProps {
  eventId: string;
  photos: PhotoItem[];
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
  onlyUnindexed?: boolean;
}

export function FaceIndexButton({
  eventId,
  photos,
  variant = "secondary",
  size = "sm",
  onlyUnindexed = false,
}: FaceIndexButtonProps) {
  const { configured, refreshWorkspace } = useWorkspace();
  const { toast } = useToast();

  const [scanning, setScanning] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);

  const candidates = photos.filter((p) => {
    if (p.eventId !== eventId || p.archived || !p.url) return false;
    if (onlyUnindexed && p.faceIndexedAt) return false;
    return true;
  });

  const handleScan = async () => {
    if (!configured) {
      toast({
        variant: "warning",
        title: "Database required",
        description: "Connect Supabase before saving face index descriptors.",
      });
      return;
    }

    if (candidates.length === 0) {
      toast({
        variant: "info",
        title: "No photos to scan",
        description: onlyUnindexed
          ? "All event photos are already indexed."
          : "Upload photos to this event first.",
      });
      return;
    }

    setScanning(true);
    setStatusText("Loading face model...");
    let totalFaces = 0;
    let scannedCount = 0;
    let failedCount = 0;

    try {
      const { ensureFaceModelsLoaded, extractEventPhotoDescriptors } = await import(
        "@/lib/face/face-client"
      );
      await ensureFaceModelsLoaded();

      for (let i = 0; i < candidates.length; i += 1) {
        const photo = candidates[i];
        setStatusText(`Scanning ${i + 1}/${candidates.length} (${totalFaces} faces)`);
        try {
          const descriptors = await extractEventPhotoDescriptors(photo.url);
          const res = await fetch(`/api/events/${eventId}/faces/index`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              photoId: photo.id,
              descriptors,
              modelVersion: FACE_MODEL_VERSION,
            }),
          });
          if (!res.ok) {
            failedCount += 1;
            continue;
          }
          totalFaces += descriptors.length;
          scannedCount += 1;
        } catch {
          failedCount += 1;
        }
      }

      await refreshWorkspace();
      toast({
        variant: failedCount > 0 && scannedCount === 0 ? "error" : "success",
        title: `Indexed ${totalFaces} face(s) across ${scannedCount} photo(s)`,
        description:
          failedCount > 0
            ? `${failedCount} photo(s) could not be scanned.`
            : "Guests can now find their photos using a selfie scan.",
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Face scan failed",
        description: err instanceof Error ? err.message : "Could not load local recognition model.",
      });
    } finally {
      setScanning(false);
      setStatusText(null);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => void handleScan()}
      disabled={scanning || candidates.length === 0}
    >
      {scanning ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : candidates.length === 0 && photos.some((p) => p.eventId === eventId && p.faceIndexedAt) ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cs-success)]" />
      ) : (
        <ScanFace className="h-3.5 w-3.5" />
      )}
      {scanning
        ? statusText ?? "Scanning..."
        : onlyUnindexed
          ? `Index Faces (${candidates.length})`
          : `Scan Faces (${candidates.length})`}
    </Button>
  );
}
