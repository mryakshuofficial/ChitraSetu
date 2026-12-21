"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Mail,
  Send,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";
import { GLOBAL_EMAIL_USE_CASES } from "@/lib/email/email-constants";

export default function AdminSmtpPage() {
  const { toast } = useToast();

  const [enabled, setEnabled] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState("587");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [hasSavedPassword, setHasSavedPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [encryption, setEncryption] = useState<"none" | "starttls" | "ssl">("starttls");
  const [senderName, setSenderName] = useState("ChitraSetu");
  const [senderEmail, setSenderEmail] = useState("");
  const [testRecipient, setTestRecipient] = useState("");

  const [lastTestStatus, setLastTestStatus] = useState<"untested" | "ok" | "failed">("untested");
  const [lastTestAt, setLastTestAt] = useState<string | null>(null);
  const [lastTestError, setLastTestError] = useState<string | null>(null);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    fetch("/api/admin/smtp")
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          setApiNotice(
            j.error ?? "Configure Supabase server credentials and sign in as SUPER_ADMIN to save SMTP."
          );
          return;
        }
        const { settings } = await r.json();
        setEnabled(Boolean(settings.enabled));
        setHost(settings.host ?? "");
        setPort(String(settings.port ?? 587));
        setUsername(settings.username ?? "");
        setHasSavedPassword(Boolean(settings.hasPassword));
        setEncryption(settings.encryption ?? "starttls");
        setSenderName(settings.senderName ?? "ChitraSetu");
        setSenderEmail(settings.senderEmail ?? "");
        setLastTestStatus(settings.lastTestStatus ?? "untested");
        setLastTestAt(settings.lastTestAt ?? null);
        setLastTestError(settings.lastTestError ?? null);
      })
      .catch(() => setApiNotice("Unable to reach /api/admin/smtp."));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          host,
          port: Number(port),
          username,
          password: password || undefined,
          encryption,
          senderName,
          senderEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ variant: "error", title: "Save failed", description: json.error ?? "Check server config." });
        return;
      }
      setHasSavedPassword((prev) => prev || Boolean(password));
      setPassword("");
      toast({ variant: "success", title: "SMTP saved securely", description: json.message });
    } finally {
      setSaving(false);
    }
  };

  const runTest = async (sendEmail: boolean) => {
    if (sendEmail && !testRecipient.trim()) {
      toast({ variant: "warning", title: "Enter a recipient email", description: "Provide an inbox for the test email." });
      return;
    }
    if (sendEmail) setSendingTest(true);
    else setTesting(true);

    try {
      const res = await fetch("/api/admin/smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sendEmail ? { recipientEmail: testRecipient.trim() } : {}),
      });
      const json = await res.json();
      if (!res.ok) {
        setLastTestStatus("failed");
        setLastTestError(json.error ?? "Connection test failed.");
        toast({ variant: "error", title: "SMTP test failed", description: json.error });
        return;
      }
      setLastTestStatus("ok");
      setLastTestAt(new Date().toISOString());
      setLastTestError(null);
      toast({ variant: "success", title: "SMTP verified", description: json.message });
    } finally {
      setTesting(false);
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--cs-text)]">
            Global SMTP Configuration
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--cs-muted-text)]">
            Encrypted server-side email transport used across the entire ChitraSetu platform.
          </p>
        </div>
        <Badge
          variant={
            lastTestStatus === "ok" ? "success" : lastTestStatus === "failed" ? "danger" : "warning"
          }
          dot
        >
          {lastTestStatus === "ok"
            ? "Connection Verified"
            : lastTestStatus === "failed"
              ? "Last Test Failed"
              : "Not Tested / Not Configured"}
        </Badge>
      </div>

      {apiNotice ? (
        <Card className="flex items-start gap-3 border-[color-mix(in_srgb,var(--cs-warning)_35%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,var(--cs-surface))] p-4 text-[12.5px]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
          <p className="leading-5 text-[var(--cs-text)]">
            {apiNotice} SMTP credentials are NEVER stored in frontend code or browser localStorage.
          </p>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="cs-tint-primary flex h-9 w-9 items-center justify-center rounded-[10px]">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div>
                <CardTitle>SMTP Server & Sender Settings</CardTitle>
                <CardDescription>
                  Password is encrypted with AES-256-GCM before saving to PostgreSQL
                </CardDescription>
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[var(--cs-text)]">
              <input
                id="smtp-enabled-toggle"
                name="smtpEnabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-[var(--cs-primary)]"
              />
              {enabled ? "Enabled" : "Disabled"}
            </label>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <label htmlFor="smtp-host" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    SMTP Host
                  </label>
                  <Input
                    id="smtp-host"
                    name="smtpHost"
                    placeholder="e.g. smtp.resend.com or smtp.gmail.com"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="smtp-port" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    SMTP Port
                  </label>
                  <Input
                    id="smtp-port"
                    name="smtpPort"
                    type="number"
                    placeholder="587"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="smtp-user" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    SMTP Username
                  </label>
                  <Input
                    id="smtp-user"
                    name="smtpUsername"
                    autoComplete="off"
                    placeholder="apikey or user@domain.com"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="smtp-pass" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    SMTP Password {hasSavedPassword ? "(Saved — leave blank to keep)" : ""}
                  </label>
                  <div className="relative">
                    <Input
                      id="smtp-pass"
                      name="smtpPassword"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={hasSavedPassword ? "••••••••••••" : "Enter SMTP password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide SMTP password" : "Show SMTP password"}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--cs-muted-text)]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="smtp-enc" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    Encryption
                  </label>
                  <select
                    id="smtp-enc"
                    name="smtpEncryption"
                    value={encryption}
                    onChange={(e) => setEncryption(e.target.value as "none" | "starttls" | "ssl")}
                    className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)]"
                  >
                    <option value="starttls">TLS (STARTTLS · 587)</option>
                    <option value="ssl">SSL (Implicit TLS · 465)</option>
                    <option value="none">None (Local Relay)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="smtp-sender-name" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    Sender Name
                  </label>
                  <Input
                    id="smtp-sender-name"
                    name="senderName"
                    placeholder="ChitraSetu"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="smtp-sender-email" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
                    Sender Email
                  </label>
                  <Input
                    id="smtp-sender-email"
                    name="senderEmail"
                    type="email"
                    placeholder="no-reply@chitrasetu.com"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cs-border)] pt-4">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cs-muted-text)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--cs-primary)]" />
                  Accessible to SUPER_ADMIN only — hidden from studio owners
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    loading={testing}
                    onClick={() => void runTest(false)}
                  >
                    <Wifi className="h-4 w-4" /> Test Connection
                  </Button>
                  <Button type="submit" loading={saving}>
                    Save Configuration
                  </Button>
                </div>
              </div>
            </form>

            {/* Send test email row */}
            <div className="mt-5 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-4">
              <p className="mb-2 text-[12.5px] font-semibold text-[var(--cs-text)]">Send Test Email</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="smtp-test-recipient"
                  name="smtpTestRecipient"
                  type="email"
                  placeholder="Enter inbox to verify delivery..."
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                />
                <Button
                  type="button"
                  variant="secondary"
                  loading={sendingTest}
                  onClick={() => void runTest(true)}
                >
                  <Send className="h-4 w-4" /> Send Test
                </Button>
              </div>
              {lastTestAt ? (
                <p className="mt-2 text-[11.5px] text-[var(--cs-muted-text)]">
                  Last checked: {new Date(lastTestAt).toLocaleString()}
                </p>
              ) : null}
              {lastTestError ? (
                <p className="mt-1.5 text-[12px] text-[var(--cs-danger)]">{lastTestError}</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>Platform Email Coverage</CardTitle>
            <CardDescription>All transactional emails routed via Global SMTP</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {GLOBAL_EMAIL_USE_CASES.map((item) => (
              <div key={item.id} className="flex items-start gap-2.5 text-[12.5px]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-primary)]" />
                <div>
                  <p className="font-medium text-[var(--cs-text)]">{item.label}</p>
                  <p className="text-[11.5px] text-[var(--cs-muted-text)]">{item.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
