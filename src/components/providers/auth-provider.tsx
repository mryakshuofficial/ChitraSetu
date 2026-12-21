"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { StudioProfile } from "@/lib/auth/auth-types";
import {
  clearDemoSession,
  getDemoSeedProfile,
  getStoredDemoSession,
  resetAllDemoAuthData,
  saveDemoSession,
} from "@/lib/auth/auth-service";

interface AuthContextValue {
  user: StudioProfile | null;
  hydrated: boolean;
  signInDemo: (profile: StudioProfile) => void;
  enterDefaultDemo: () => StudioProfile;
  signOut: () => void;
  resetDemo: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StudioProfile | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = getStoredDemoSession();
    setUser(stored);
    setHydrated(true);
  }, []);

  const signInDemo = useCallback((profile: StudioProfile) => {
    saveDemoSession(profile);
    setUser(profile);
  }, []);

  const enterDefaultDemo = useCallback(() => {
    const seed = getDemoSeedProfile();
    saveDemoSession(seed);
    setUser(seed);
    return seed;
  }, []);

  const signOut = useCallback(() => {
    clearDemoSession();
    setUser(null);
  }, []);

  const resetDemo = useCallback(() => {
    resetAllDemoAuthData();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, hydrated, signInDemo, enterDefaultDemo, signOut, resetDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
