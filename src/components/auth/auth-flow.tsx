"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  Moon,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CountrySelect } from "@/components/auth/country-select";
import { OtpInput } from "@/components/auth/otp-input";
import { SmartImage } from "@/components/ui/smart-image";
import { getManifestImageById } from "@/lib/image-manifest";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  COUNTRY_CODES,
  formatAuthIdentifier,
  RESEND_COOLDOWN_SECONDS,
  validateEmailInput,
  validatePhoneInput,
} from "@/lib/auth/auth-service";
import type { AuthMethod, CountryCodeOption } from "@/lib/auth/auth-types";
import { BRAND } from "@/lib/design-tokens";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type AuthStep = "entry" | "verify" | "onboarding" | "forgot" | "success";
type SignInMode = "otp" | "password";

export function AuthFlow() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, hydrated, refreshUser } = useAuth();
  const { toast } = useToast();
  const supabaseReady = isSupabaseConfigured();
  const heroPrimary = getManifestImageById("wedding-couple-01");
  const heroSecondary = getManifestImageById("wedding-mandap-01");
  const heroTertiary = getManifestImageById("haldi-celebration-01");

  const [step, setStep] = useState<AuthStep>("entry");
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [signInMode, setSignInMode] = useState<SignInMode>("otp");
  const [country, setCountry] = useState<CountryCodeOption>(COUNTRY_CODES[0]);
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [fullName, setFullName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [successMessage, setSuccessMessage] = useState("Opening workspace...");

  // Auto-redirect already authenticated users directly to their dashboard/admin console
  // so they never have to sign in again until they explicitly sign out.
  useEffect(() => {
    if (!supabaseReady || !hydrated || !user || step !== "entry") return;
    if (user.platformRole === "SUPER_ADMIN") {
      router.replace("/admin");
      return;
    }
    if (user.studioId) {
      const requested =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const safeTarget =
        requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.startsWith("/login")
          ? requested
          : "/dashboard";
      router.replace(safeTarget);
    }
  }, [supabaseReady, hydrated, user, step, router]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const identifier = formatAuthIdentifier(method, country.code, phoneInput, emailInput);

  const routeAfterAuth = async (userId: string) => {
    const client = createSupabaseBrowserClient();
    if (!client) return;
    const { data: profile } = await client
      .from("profiles")
      .select("platform_role, full_name")
      .eq("id", userId)
      .maybeSingle();

    await refreshUser();

    if (profile?.platform_role === "SUPER_ADMIN") {
      setSuccessMessage("Opening Platform Super Admin console...");
      setStep("success");
      window.setTimeout(() => router.replace("/admin"), 350);
      return;
    }

    if (!profile) {
      setStep("onboarding");
      return;
    }

    const requested =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("redirect")
        : null;
    const safeTarget =
      requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.startsWith("/login")
        ? requested
        : "/dashboard";

    setSuccessMessage(`Welcome back, ${profile.full_name.split(" ")[0]}.`);
    setStep("success");
    window.setTimeout(() => router.replace(safeTarget), 350);
  };

  const handleEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const localErr =
      method === "phone"
        ? validatePhoneInput(country, phoneInput)
        : validateEmailInput(emailInput);
    if (localErr) {
      setError(localErr);
      return;
    }

    if (!supabaseReady) {
      setError("Authentication backend is not configured. Configure Supabase environment variables to sign in.");
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) return;

    if (signInMode === "password") {
      if (!passwordInput) {
        setError("Please enter your password.");
        return;
      }
      setLoading(true);
      const { data, error: signErr } = await client.auth.signInWithPassword(
        method === "phone"
          ? { phone: identifier, password: passwordInput }
          : { email: identifier, password: passwordInput }
      );
      setLoading(false);
      if (signErr || !data.user) {
        setError(signErr?.message ?? "Invalid sign-in credentials.");
        return;
      }
      await routeAfterAuth(data.user.id);
      return;
    }

    setLoading(true);
    if (method === "email") {
      try {
        const res = await fetch("/api/auth/email-otp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: identifier }),
        });
        const json = await res.json();
        setLoading(false);
        if (!res.ok) {
          setError(json.error ?? "Could not send verification code.");
          return;
        }
        setOtpValue("");
        setCountdown(RESEND_COOLDOWN_SECONDS);
        setStep("verify");
        toast({
          variant: "success",
          title: "Verification code sent",
          description: "Check your email inbox for the 6-digit code.",
        });
        return;
      } catch {
        setLoading(false);
        setError("Could not reach the email verification service.");
        return;
      }
    }

    const { error: otpErr } = await client.auth.signInWithOtp({ phone: identifier });
    setLoading(false);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }

    setOtpValue("");
    setCountdown(RESEND_COOLDOWN_SECONDS);
    setStep("verify");
    toast({
      variant: "success",
      title: "Verification code sent",
      description: "Check your SMS inbox.",
    });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const token = otpValue.replace(/\D/g, "");
    if (token.length !== 6) {
      setError("Enter all 6 digits of the verification code.");
      setOtpShakeKey((k) => k + 1);
      return;
    }
    const client = createSupabaseBrowserClient();
    if (!client) return;

    setLoading(true);
    if (method === "email") {
      try {
        const res = await fetch("/api/auth/email-otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: identifier, code: token }),
        });
        const json = await res.json();
        if (!res.ok || !json.tokenHash) {
          setLoading(false);
          setError(json.error ?? "Invalid or expired verification code.");
          setOtpShakeKey((k) => k + 1);
          return;
        }
        const { data, error: sessionErr } = await client.auth.verifyOtp({
          token_hash: json.tokenHash,
          type: "email",
        });
        setLoading(false);
        if (sessionErr || !data.user) {
          setError(sessionErr?.message ?? "Could not establish session.");
          setOtpShakeKey((k) => k + 1);
          return;
        }
        await routeAfterAuth(data.user.id);
        return;
      } catch {
        setLoading(false);
        setError("Verification request failed. Please try again.");
        return;
      }
    }

    const { data, error: verifyErr } = await client.auth.verifyOtp({
      phone: identifier,
      token,
      type: "sms",
    });
    setLoading(false);

    if (verifyErr || !data.user) {
      setError(verifyErr?.message ?? "Invalid or expired verification code.");
      setOtpShakeKey((k) => k + 1);
      return;
    }

    await routeAfterAuth(data.user.id);
  };

  const handleResend = async () => {
    if (countdown > 0 || !supabaseReady) return;
    const client = createSupabaseBrowserClient();
    if (!client) return;
    setError(null);
    setLoading(true);
    if (method === "email") {
      try {
        const res = await fetch("/api/auth/email-otp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: identifier }),
        });
        const json = await res.json();
        setLoading(false);
        if (!res.ok) {
          setError(json.error ?? "Could not resend code.");
          return;
        }
        setCountdown(RESEND_COOLDOWN_SECONDS);
        toast({ variant: "info", title: "New code sent to your email" });
        return;
      } catch {
        setLoading(false);
        setError("Could not reach email service.");
        return;
      }
    }
    const { error: otpErr } = await client.auth.signInWithOtp({ phone: identifier });
    setLoading(false);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }
    setCountdown(RESEND_COOLDOWN_SECONDS);
    toast({ variant: "info", title: "New code sent" });
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (studioName.trim().length < 2) {
      setError("Please enter your studio name.");
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) return;
    setLoading(true);
    const {
      data: { user: currentUser },
    } = await client.auth.getUser();
    if (!currentUser) {
      setLoading(false);
      setError("Session expired. Please sign in again.");
      return;
    }

    const { error: profErr } = await client.from("profiles").upsert(
      {
        id: currentUser.id,
        full_name: fullName.trim(),
        email: currentUser.email ?? null,
        phone: currentUser.phone ?? null,
        platform_role: "USER",
      },
      { onConflict: "id" }
    );
    if (profErr) {
      setLoading(false);
      setError(profErr.message);
      return;
    }

    const slug = `${studioName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36)}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: studio, error: studioErr } = await client
      .from("studios")
      .insert({ name: studioName.trim(), slug, owner_id: currentUser.id })
      .select("id")
      .single();
    if (studioErr || !studio) {
      setLoading(false);
      setError(studioErr?.message ?? "Could not create studio workspace.");
      return;
    }

    await client.from("studio_members").insert({
      studio_id: studio.id,
      user_id: currentUser.id,
      role: "Owner",
      status: "active",
    });

    await refreshUser();
    setLoading(false);
    setSuccessMessage(`Workspace "${studioName.trim()}" created.`);
    setStep("success");
    window.setTimeout(() => router.push("/dashboard"), 500);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const localErr = validateEmailInput(emailInput);
    if (localErr) {
      setError(localErr);
      return;
    }
    if (!supabaseReady) {
      setError("Password recovery requires configured Supabase Auth credentials.");
      return;
    }
    const client = createSupabaseBrowserClient();
    if (!client) return;
    setLoading(true);
    const { error: recErr } = await client.auth.resetPasswordForEmail(
      emailInput.trim().toLowerCase(),
      { redirectTo: `${window.location.origin}/dashboard/settings` }
    );
    setLoading(false);
    if (recErr) {
      setError(recErr.message);
      return;
    }
    toast({
      variant: "success",
      title: "Password reset link sent",
      description: "Check your email inbox if an account exists for that address.",
    });
    setStep("entry");
  };

  return (
    <div className="relative flex min-h-screen w-full overflow-x-clip bg-[var(--cs-bg)] text-[var(--cs-text)]">
      {/* Subtle ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-40 -left-40 h-[540px] w-[540px] rounded-full opacity-[0.14]"
          style={{ background: "radial-gradient(circle, var(--cs-primary) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -right-40 -bottom-40 h-[520px] w-[520px] rounded-full opacity-[0.12]"
          style={{ background: "radial-gradient(circle, var(--cs-chart-2) 0%, transparent 70%)" }}
        />
      </div>

      {/* Left Brand Panel */}
      <aside className="relative hidden w-[46%] max-w-[640px] flex-col justify-between border-r border-[var(--cs-border)] bg-[var(--cs-surface)] p-10 lg:flex xl:p-12">
        <div className="flex items-center justify-between">
          <ChitraSetuLogo size="lg" showTagline />
          <Badge variant="primary" dot>
            Photography SaaS
          </Badge>
        </div>

        <div className="my-8 flex flex-col gap-6">
          <div className="max-w-[460px] space-y-3">
            <h1 className="text-[32px] font-semibold leading-[1.16] tracking-[-0.025em] text-[var(--cs-text)] xl:text-[34px]">
              Organize every event. Deliver every memory securely.
            </h1>
            <p className="text-[14.5px] leading-6 text-[var(--cs-muted-text)]">
              Multi-tenant workspace for photographers and studios with isolated event storage,
              Google Drive connections, client galleries, and QR-based guest access.
            </p>
          </div>

          <div className="grid grid-cols-12 items-stretch gap-3.5">
            <div
              className="col-span-7 overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]"
              style={{ boxShadow: "var(--cs-shadow-card)" }}
            >
              <SmartImage
                src={heroPrimary.url}
                alt={heroPrimary.alt}
                source={heroPrimary.source}
                fallbackLabel="Wedding Ceremony"
                aspectClassName="h-full min-h-[250px]"
                priority
              />
            </div>
            <div className="col-span-5 flex flex-col gap-3.5">
              <div
                className="overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]"
                style={{ boxShadow: "var(--cs-shadow-card)" }}
              >
                <SmartImage
                  src={heroSecondary.url}
                  alt={heroSecondary.alt}
                  source={heroSecondary.source}
                  fallbackLabel="Floral Mandap"
                  aspectClassName="aspect-[16/10]"
                />
              </div>
              <div
                className="overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]"
                style={{ boxShadow: "var(--cs-shadow-card)" }}
              >
                <SmartImage
                  src={heroTertiary.url}
                  alt={heroTertiary.alt}
                  source={heroTertiary.source}
                  fallbackLabel="Haldi Celebration"
                  aspectClassName="aspect-[16/10]"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--cs-border)] pt-5 text-[12px] text-[var(--cs-muted-text)]">
          <ShieldCheck className="h-4 w-4 text-[var(--cs-primary)]" strokeWidth={1.9} />
          <span>Protected by Row Level Security &amp; encrypted server-side credentials</span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="relative z-10 flex flex-1 flex-col justify-between p-5 sm:p-8 lg:p-10">
        <div className="flex items-center justify-between gap-3">
          <div className="lg:hidden">
            <ChitraSetuLogo size="md" showTagline />
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            {hydrated && user ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push(user.platformRole === "SUPER_ADMIN" ? "/admin" : "/dashboard")}
              >
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-[440px]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: MOTION_EASE }}
            className="rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-6 sm:p-7"
            style={{ boxShadow: "var(--cs-shadow-card-hover)" }}
          >
            {!supabaseReady ? (
              <div className="mb-5 flex flex-col gap-2.5 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-warning)_36%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,transparent)] px-3 py-2.5 text-[12px]">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
                  <div>
                    <p className="font-semibold text-[var(--cs-text)]">Local Seed Workspace Active</p>
                    <p className="mt-0.5 text-[var(--cs-muted-text)]">
                      Connect Supabase in <code className="font-mono">.env.local</code> anytime to switch to live authentication &amp; PostgreSQL.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => router.push("/dashboard")}
                >
                  Open Local Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null}

            <AnimatePresence mode="wait" initial={false}>
              {step === "entry" ? (
                <motion.div
                  key="entry"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                >
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                    Sign in to {BRAND.name}
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-5 text-[var(--cs-muted-text)]">
                    {method === "phone"
                      ? "Sign in with your mobile number using OTP or password."
                      : "Sign in with your email address using OTP or password."}
                  </p>

                  <div
                    role="tablist"
                    aria-label="Authentication method"
                    className="mt-5 grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-1"
                  >
                    {(["phone", "email"] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={method === tab}
                        onClick={() => {
                          setMethod(tab);
                          setError(null);
                        }}
                        className={cn(
                          "inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium transition-colors",
                          method === tab
                            ? "border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-text)] shadow-sm"
                            : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                        )}
                      >
                        {tab === "phone" ? (
                          <>
                            <Phone className="h-3.5 w-3.5" /> Phone
                          </>
                        ) : (
                          <>
                            <Mail className="h-3.5 w-3.5" /> Email
                          </>
                        )}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleEntrySubmit} className="mt-5 space-y-4" noValidate>
                    {method === "phone" ? (
                      <div>
                        <label htmlFor="auth-phone-input" className="mb-1.5 block text-[12.5px] font-medium">
                          Mobile number
                        </label>
                        <div className="flex gap-2">
                          <CountrySelect value={country} onChange={setCountry} disabled={loading} />
                          <Input
                            id="auth-phone-input"
                            name="phoneNumber"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel-national"
                            placeholder={country.placeholder}
                            value={phoneInput}
                            error={Boolean(error)}
                            disabled={loading}
                            onChange={(e) => {
                              setPhoneInput(e.target.value.replace(/[^\d\s-]/g, ""));
                              if (error) setError(null);
                            }}
                            className="tabular-nums"
                          />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label htmlFor="auth-email-input" className="mb-1.5 block text-[12.5px] font-medium">
                          Email address
                        </label>
                        <Input
                          id="auth-email-input"
                          name="emailAddress"
                          type="email"
                          autoComplete="email"
                          placeholder="name@yourstudio.com"
                          value={emailInput}
                          error={Boolean(error)}
                          disabled={loading}
                          onChange={(e) => {
                            setEmailInput(e.target.value);
                            if (error) setError(null);
                          }}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="inline-flex rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSignInMode("otp");
                            setError(null);
                          }}
                          className={cn(
                            "cursor-pointer rounded-[6px] px-2.5 py-1 font-medium",
                            signInMode === "otp"
                              ? "bg-[var(--cs-surface)] text-[var(--cs-primary)] shadow-sm"
                              : "text-[var(--cs-muted-text)]"
                          )}
                        >
                          One-time OTP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSignInMode("password");
                            setError(null);
                          }}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 font-medium",
                            signInMode === "password"
                              ? "bg-[var(--cs-surface)] text-[var(--cs-primary)] shadow-sm"
                              : "text-[var(--cs-muted-text)]"
                          )}
                        >
                          <KeyRound className="h-3 w-3" /> Password
                        </button>
                      </div>
                      {signInMode === "password" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMethod("email");
                            setError(null);
                            setStep("forgot");
                          }}
                          className="cursor-pointer font-medium text-[var(--cs-primary)] hover:underline"
                        >
                          Forgot password?
                        </button>
                      ) : null}
                    </div>

                    {signInMode === "password" ? (
                      <div>
                        <label htmlFor="auth-password-input" className="mb-1.5 block text-[12.5px] font-medium">
                          Password
                        </label>
                        <div className="relative">
                          <Input
                            id="auth-password-input"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            value={passwordInput}
                            disabled={loading}
                            onChange={(e) => {
                              setPasswordInput(e.target.value);
                              if (error) setError(null);
                            }}
                            className="pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--cs-muted-text)]"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {error ? (
                      <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
                        {error}
                      </p>
                    ) : null}

                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      {signInMode === "password" ? "Sign in with Password" : "Continue with OTP"}
                      {!loading ? <ArrowRight className="h-4 w-4" /> : null}
                    </Button>
                  </form>
                </motion.div>
              ) : null}

              {step === "verify" ? (
                <motion.div
                  key="verify"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStep("entry");
                      setError(null);
                    }}
                    className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Edit {method === "phone" ? "number" : "email"}
                  </button>
                  <h2 className="text-[22px] font-semibold">Enter verification code</h2>
                  <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
                    Enter the 6-digit code sent to {identifier}.
                  </p>
                  <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                    <OtpInput
                      value={otpValue}
                      onChange={(next) => {
                        setOtpValue(next);
                        if (error) setError(null);
                      }}
                      disabled={loading}
                      error={Boolean(error)}
                      shakeKey={otpShakeKey}
                    />
                    {error ? (
                      <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
                        {error}
                      </p>
                    ) : null}
                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      Verify &amp; Continue
                    </Button>
                  </form>
                  <div className="mt-4 flex items-center justify-between text-[12.5px]">
                    <span className="text-[var(--cs-muted-text)]">Didn&apos;t receive a code?</span>
                    {countdown > 0 ? (
                      <span className="tabular-nums text-[var(--cs-muted-text)]">Resend in {countdown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleResend()}
                        className="inline-flex cursor-pointer items-center gap-1 font-medium text-[var(--cs-primary)] hover:underline"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Resend OTP
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : null}

              {step === "onboarding" ? (
                <motion.div
                  key="onboarding"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <h2 className="text-[22px] font-semibold">Set up your studio</h2>
                  <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
                    Complete your profile to create your workspace.
                  </p>
                  <form onSubmit={handleOnboarding} className="mt-5 space-y-4">
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                      <Input
                        id="onboarding-fullname"
                        name="fullName"
                        placeholder="Full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                      <Input
                        id="onboarding-studio"
                        name="studioName"
                        placeholder="Studio or workspace name"
                        value={studioName}
                        onChange={(e) => setStudioName(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    {error ? (
                      <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
                        {error}
                      </p>
                    ) : null}
                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      Create Studio Workspace
                    </Button>
                  </form>
                </motion.div>
              ) : null}

              {step === "forgot" ? (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStep("entry");
                      setError(null);
                    }}
                    className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                  </button>
                  <h2 className="text-[21px] font-semibold">Reset your password</h2>
                  <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
                    Enter your email address to receive a password reset link.
                  </p>
                  <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                    <Input
                      id="forgot-email-input"
                      name="forgotEmail"
                      type="email"
                      placeholder="name@yourstudio.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                    />
                    {error ? (
                      <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
                        {error}
                      </p>
                    ) : null}
                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      Send Reset Link
                    </Button>
                  </form>
                </motion.div>
              ) : null}

              {step === "success" ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-6 text-center"
                >
                  <div className="cs-tint-success mb-4 flex h-14 w-14 items-center justify-center rounded-full">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h2 className="text-[20px] font-semibold">Signed in</h2>
                  <p className="mt-1 text-[13.5px] text-[var(--cs-muted-text)]">{successMessage}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--cs-muted-text)]">
          <span>
            {BRAND.name} · {BRAND.tagline}
          </span>
        </div>
      </main>
    </div>
  );
}
