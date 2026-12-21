"use client";

import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";
import { evaluatePasswordStrength, passwordPolicySchema } from "@/lib/security/schemas";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface PasswordSecurityCardProps {
  title?: string;
  description?: string;
  passwordAlreadySet?: boolean;
}

export function PasswordSecurityCard({
  title = "Password & Account Security",
  description = "Set or update your password using Supabase Auth (optional for OTP-only users).",
  passwordAlreadySet = false,
}: PasswordSecurityCardProps) {
  const { toast } = useToast();
  const supabaseReady = isSupabaseConfigured();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const barColor =
    strength.score <= 1
      ? "var(--cs-danger)"
      : strength.score === 2
        ? "var(--cs-warning)"
        : "var(--cs-success)";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = passwordPolicySchema.safeParse(newPassword);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Password does not meet policy requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Password confirmation does not match.");
      return;
    }

    if (!supabaseReady) {
      toast({
        variant: "warning",
        title: "Supabase Auth not configured",
        description:
          "Password updates require live Supabase credentials in .env.local. No password was stored locally.",
      });
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) return;

    setLoading(true);
    const { error: updateErr } = await client.auth.updateUser({ password: newPassword });
    setLoading(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    toast({
      variant: "success",
      title: passwordAlreadySet ? "Password updated" : "Password set successfully",
      description: "You can now sign in with your password or OTP.",
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div className="cs-tint-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]">
            <KeyRound className="h-4.5 w-4.5" strokeWidth={1.85} />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
        <Badge variant={supabaseReady ? "success" : "warning"} dot>
          {supabaseReady ? "Supabase Auth" : "Setup Required"}
        </Badge>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sec-new-password"
                className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
              >
                {passwordAlreadySet ? "New password" : "Create password"}
              </label>
              <div className="relative">
                <Input
                  id="sec-new-password"
                  name="newPassword"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Min 8 chars, A-Z, a-z, 0-9"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-confirm-password"
                className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
              >
                Confirm password
              </label>
              <div className="relative">
                <Input
                  id="sec-confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {newPassword ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="text-[var(--cs-muted-text)]">Password strength</span>
                <span className="font-medium text-[var(--cs-text)]">{strength.label}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-1.5 rounded-full bg-[var(--cs-surface-muted)]"
                    style={{
                      backgroundColor: strength.score >= idx ? barColor : undefined,
                    }}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
              <ShieldCheck className="h-4 w-4 text-[var(--cs-primary)]" />
              Passwords are never logged or stored in browser storage.
            </span>
            <Button type="submit" loading={loading}>
              {passwordAlreadySet ? "Change Password" : "Set Password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
