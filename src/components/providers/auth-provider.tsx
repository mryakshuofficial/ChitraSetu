"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { PlatformRole, StudioRole } from "@/lib/supabase/database.types";

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  studioId: string | null;
  studioName: string | null;
  email: string | null;
  phone: string | null;
  platformRole: PlatformRole;
  studioRole: StudioRole | null;
  passwordSet: boolean;
}

interface AuthContextValue {
  user: AuthenticatedUser | null;
  hydrated: boolean;
  configured: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const loadSession = useCallback(async (opts?: { silentOnError?: boolean }) => {
    if (!configured) {
      setUser(null);
      setHydrated(true);
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) {
      setUser(null);
      setHydrated(true);
      return;
    }

    try {
      const {
        data: { user: authUser },
        error: userErr,
      } = await client.auth.getUser();

      if (userErr || !authUser) {
        if (!opts?.silentOnError || userErr?.status === 401 || userErr?.status === 403) {
          setUser(null);
        }
        setHydrated(true);
        return;
      }

      const [profileRes, membershipRes] = await Promise.all([
        client
          .from("profiles")
          .select("full_name, email, phone, platform_role, password_set")
          .eq("id", authUser.id)
          .maybeSingle(),
        client
          .from("studio_members")
          .select("studio_id, role, studios(name)")
          .eq("user_id", authUser.id)
          .eq("status", "active")
          .limit(1)
          .maybeSingle(),
      ]);

      const joinedStudio = membershipRes.data?.studios as unknown as { name?: string } | null;

      setUser({
        id: authUser.id,
        fullName:
          profileRes.data?.full_name ?? authUser.user_metadata?.full_name ?? authUser.email ?? "User",
        email: profileRes.data?.email ?? authUser.email ?? null,
        phone: profileRes.data?.phone ?? authUser.phone ?? null,
        platformRole: (profileRes.data?.platform_role as PlatformRole) ?? "USER",
        studioId: membershipRes.data?.studio_id ?? null,
        studioName: joinedStudio?.name ?? null,
        studioRole: (membershipRes.data?.role as StudioRole) ?? null,
        passwordSet: Boolean(profileRes.data?.password_set),
      });
    } catch {
      // Do not abruptly log the user out on a transient network hiccup
      if (!opts?.silentOnError) {
        setUser(null);
      }
    } finally {
      setHydrated(true);
    }
  }, [configured]);

  useEffect(() => {
    void loadSession();
    if (!configured) return;
    const client = createSupabaseBrowserClient();
    if (!client) return;

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setUser(null);
        setHydrated(true);
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        void loadSession({ silentOnError: true });
      }
    });

    return () => subscription.unsubscribe();
  }, [configured, loadSession]);

  const signOut = useCallback(async () => {
    const client = createSupabaseBrowserClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        hydrated,
        configured,
        refreshUser: () => loadSession({ silentOnError: false }),
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
