"use client";

import { useCallback, useEffect, useState } from "react";

export interface AdminStudioRow {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended" | "pending";
  storage_quota_bytes: number;
  plan_tier: string;
  created_at: string;
}

export interface AdminUserRow {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  platform_role: "USER" | "SUPER_ADMIN";
  status: "active" | "suspended" | "pending";
  created_at: string;
}

export interface AdminEventRow {
  id: string;
  studio_id: string;
  title: string;
  slug: string;
  event_type: string;
  status: string;
  photo_count: number;
  storage_used_bytes: number;
  created_at: string;
}

export interface AdminLogRow {
  id: string;
  actor_role: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminOverviewData {
  metrics: {
    studiosCount: number;
    newStudios30d: number;
    usersCount: number;
    eventsCount: number;
    photosCount: number;
    totalStorageBytes: number;
  };
  charts: {
    studioGrowth: Array<{ label: string; count: number }>;
    userGrowth: Array<{ label: string; count: number }>;
    eventGrowth: Array<{ label: string; count: number }>;
    storageSeries: Array<{ label: string; gb: number }>;
    eventCategories: Array<{ name: string; count: number }>;
    storageProviders: Array<{ provider: string; count: number }>;
  };
  studios: AdminStudioRow[];
  users: AdminUserRow[];
  events: AdminEventRow[];
  logs: AdminLogRow[];
  integrations: {
    supabasePublic: boolean;
    supabaseServiceRole: boolean;
    encryptionKey: boolean;
    googleOAuth: boolean;
    faceMatchService: boolean;
    smtpEnabled: boolean;
    smtpStatus: string;
    smtpLastTestAt: string | null;
  };
}

export function useAdminOverview() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Failed to load platform data.");
        return;
      }
      setData(json as AdminOverviewData);
    } catch {
      setError("Network error while fetching platform data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(value >= 10 || idx === 0 ? 0 : 2)} ${units[idx]}`;
}
