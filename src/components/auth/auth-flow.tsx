"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Mail,
  Moon,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import Link from "next/link";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import { CountrySelect } from "@/components/auth/country-select";
import { OtpInput } from "@/components/auth/otp-input";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  completeStudioOnboarding,
  COUNTRY_CODES,
  DEMO_EXISTING_EMAIL,
  DEMO_EXISTING_PHONE,
  requestOtpChallenge,
  RESEND_COOLDOWN_SECONDS,
  validateEmailInput,
  validatePhoneInput,
  verifyOtpChallenge,
} from "@/lib/auth/auth-service";
import type { AuthMethod, CountryCodeOption, OtpChallenge } from "@/lib/auth/auth-types";
import { getManifestImageById } from "@/lib/image-manifest";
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
  const { signInDemo, user, hydrated } = useAuth();
  const { toast } = useToast();

  const supabaseReady = isSupabaseConfigured();

  const [step, setStep] = useState<AuthStep>("entry");
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [signInMode, setSignInMode] = useState<SignInMode>("otp");
  const [country, setCountry] = useState<CountryCodeOption>(COUNTRY_CODES[0]);
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [otpValue, setOtpValue] = useState("");
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [fullName, setFullName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [successMessage, setSuccessMessage] = useState("Opening your dashboard...");

  const heroPrimary = getManifestImageById("wedding-couple-01");
  const heroSecondary = getManifestImageById("wedding-mandap-01");
  const heroTertiary = getManifestImageById("haldi-celebration-01");

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    if (method === "phone") {
      const localErr = validatePhoneInput(country, phoneInput);
      if (localErr) {
        setError(localErr);
        return;
      }
    } else {
      const localErr = validateEmailInput(emailInput);
      if (localErr) {
        setError(localErr);
        return;
      }
    }

    // Real Supabase Password Sign-In path
    if (signInMode === "password") {
      if (!passwordInput || passwordInput.length < 6) {
        setError("Please enter your password.");
        return;
      }
      if (!supabaseReady) {
        setError(
          "Password sign-in requires live Supabase credentials in .env.local. No password check was faked."
        );
        return;
      }
      const client = createSupabaseBrowserClient();
      if (!client) return;
      setLoading(true);
      const digits = phoneInput.replace(/\D/g, "");
      const credentials =
        method === "phone"
          ? { phone: `${country.code}${digits}`, password: passwordInput }
          : { email: emailInput.trim().toLowerCase(), password: passwordInput };
      const { data, error: signErr } = await client.auth.signInWithPassword(credentials);
      if (signErr || !data.user) {
        setLoading(false);
        setError(signErr?.message ?? "Invalid credentials.");
        return;
      }
      const { data: profile } = await client
        .from("profiles")
        .select("platform_role, full_name")
        .eq("id", data.user.id)
        .single();
      setLoading(false);
      const targetRoute = profile?.platform_role === "SUPER_ADMIN" ? "/admin" : "/dashboard";
      setSuccessMessage(
        targetRoute === "/admin"
          ? "Opening isolated Super Admin dashboard..."
          : `Welcome back${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}. Opening dashboard...`
      );
      setStep("success");
      window.setTimeout(() => router.push(targetRoute), 650);
      return;
    }

    // Real Supabase OTP Sign-In path when credentials are configured
    if (supabaseReady) {
      const client = createSupabaseBrowserClient();
      if (!client) return;
      setLoading(true);
      const digits = phoneInput.replace(/\D/g, "");
      const { error: otpErr } = await client.auth.signInWithOtp(
        method === "phone"
          ? { phone: `${country.code}${digits}` }
          : { email: emailInput.trim().toLowerCase() }
      );
      setLoading(false);
      if (otpErr) {
        setError(otpErr.message);
        return;
      }
      toast({
        variant: "success",
        title: "Verification code sent",
        description: method === "phone" ? "Check your SMS inbox." : "Check your email inbox.",
      });
    }

    setLoading(true);
    const res = await requestOtpChallenge({
      method,
      dialCode: country.code,
      rawPhone: phoneInput,
      email: emailInput,
    });
    setLoading(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Unable to create demo verification challenge.");
      return;
    }

    setChallenge(res.data);
    setOtpValue("");
    setCountdown(RESEND_COOLDOWN_SECONDS);
    setStep("verify");
    if (!supabaseReady) {
      toast({
        variant: "info",
        title: "DEMO MODE code ready",
        description: `No SMS or email was sent. Preview code: ${res.data.demoPreviewCode}`,
      });
    }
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
      setError("Password recovery requires Supabase Auth and Global SMTP configuration.");
      return;
    }
    const client = createSupabaseBrowserClient();
    if (!client) return;
    setLoading(true);
    const { error: recErr } = await client.auth.resetPasswordForEmail(emailInput.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/dashboard/settings`,
    });
    setLoading(false);
    if (recErr) {
      setError(recErr.message);
      return;
    }
    toast({
      variant: "success",
      title: "Recovery link sent",
      description: "If this email exists, a reset link is on its way.",
    });
    setStep("entry");
  };

  const handleResendOtp = async () => {
    if (!challenge || countdown > 0 || resending) return;
    setError(null);
    setResending(true);

    const res = await requestOtpChallenge({
      method: challenge.method,
      dialCode: challenge.dialCode,
      rawPhone: challenge.rawPhone,
      email: challenge.method === "email" ? challenge.identifier : undefined,
    });
    setResending(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Could not regenerate demo code.");
      return;
    }

    setChallenge(res.data);
    setOtpValue("");
    setCountdown(RESEND_COOLDOWN_SECONDS);
    toast({
      variant: "info",
      title: "New DEMO MODE code generated",
      description: `Preview code refreshed: ${res.data.demoPreviewCode}`,
    });
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!challenge) return;
    setError(null);

    if (otpValue.replace(/\D/g, "").length !== 6) {
      setError("Please enter all 6 digits of the verification code.");
      setOtpShakeKey((k) => k + 1);
      return;
    }

    setLoading(true);
    const res = await verifyOtpChallenge(challenge, otpValue);
    setLoading(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Verification failed.");
      setOtpShakeKey((k) => k + 1);
      return;
    }

    if (res.data.isExistingUser && res.data.profile) {
      signInDemo(res.data.profile);
      setSuccessMessage(`Welcome back, ${res.data.profile.fullName.split(" ")[0]}. Opening dashboard...`);
      setStep("success");
      toast({
        variant: "success",
        title: "Signed in (DEMO MODE)",
        description: `Entered ${res.data.profile.studioName}.`,
      });
      window.setTimeout(() => router.push("/dashboard"), 750);
    } else {
      setStep("onboarding");
      toast({
        variant: "success",
        title: "Verified in DEMO MODE",
        description: "Complete your studio profile to continue.",
      });
    }
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError(null);

    setLoading(true);
    const res = await completeStudioOnboarding({
      challenge,
      fullName,
      studioName,
    });
    setLoading(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Could not save studio details.");
      return;
    }

    signInDemo(res.data);
    setSuccessMessage(`Workspace "${res.data.studioName}" is ready. Launching dashboard...`);
    setStep("success");
    toast({
      variant: "success",
      title: "Studio workspace created (DEMO)",
      description: `Welcome to ${BRAND.name}, ${res.data.fullName}.`,
    });
    window.setTimeout(() => router.push("/dashboard"), 800);
  };

  const fillExistingDemo = () => {
    setError(null);
    if (method === "phone") {
      setCountry(COUNTRY_CODES[0]);
      setPhoneInput(DEMO_EXISTING_PHONE.replace("+91", ""));
    } else {
      setEmailInput(DEMO_EXISTING_EMAIL);
    }
  };

  const fillNewDemo = () => {
    setError(null);
    if (method === "phone") {
      setCountry(COUNTRY_CODES[0]);
      setPhoneInput("9898011223");
    } else {
      setEmailInput("studio@example.com");
    }
  };

  const copyDemoCode = () => {
    if (!challenge) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(challenge.demoPreviewCode).catch(() => {});
    }
    setOtpValue(challenge.demoPreviewCode);
    setError(null);
    toast({
      variant: "info",
      title: "Demo code filled",
      description: `Inserted session code ${challenge.demoPreviewCode}.`,
    });
  };

  return (
    <div className="relative flex min-h-screen w-full overflow-x-clip bg-[var(--cs-bg)] text-[var(--cs-text)]">
      {/* Subtle ambient background motion (GPU-composited, soft radial falloff) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          animate={{ x: [0, 28, 0], y: [0, -18, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-40 -left-40 h-[560px] w-[560px] rounded-full opacity-[0.16]"
          style={{
            background: "radial-gradient(circle, var(--cs-primary) 0%, transparent 70%)",
          }}
        />
        <motion.div
          animate={{ x: [0, -24, 0], y: [0, 22, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -right-40 -bottom-40 h-[540px] w-[540px] rounded-full opacity-[0.14]"
          style={{
            background: "radial-gradient(circle, var(--cs-chart-2) 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Left visual showcase panel (Desktop) */}
      <aside className="relative hidden w-[48%] max-w-[680px] flex-col justify-between overflow-hidden border-r border-[var(--cs-border)] bg-[var(--cs-surface)] p-10 lg:flex xl:p-12">
        <div className="relative z-10 flex items-center justify-between">
          <ChitraSetuLogo size="lg" showTagline />
          <Badge variant="primary" dot>
            Studio SaaS
          </Badge>
        </div>

        <div className="relative z-10 my-8 flex flex-col gap-6">
          <div className="max-w-[460px]">
            <h1 className="text-[32px] font-semibold leading-[1.18] tracking-[-0.025em] text-[var(--cs-text)] xl:text-[36px]">
              Deliver every event photo to the right face, effortlessly.
            </h1>
            <p className="mt-3 text-[15px] leading-6 text-[var(--cs-muted-text)]">
              Organize weddings, publish QR-ready galleries, and manage studio teams from one calm,
              modern workspace built for Indian photographers and studios.
            </p>
          </div>

          {/* Curated manifest image grid */}
          <div className="grid grid-cols-12 items-stretch gap-3.5">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: MOTION_EASE }}
              className="col-span-7 overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]"
              style={{ boxShadow: "var(--cs-shadow-card)" }}
            >
              <SmartImage
                src={heroPrimary.url}
                alt={heroPrimary.alt}
                source={heroPrimary.source}
                fallbackLabel="Aarav & Priya Wedding"
                aspectClassName="h-full min-h-[260px]"
                priority
              />
            </motion.div>
            <div className="col-span-5 flex flex-col gap-3.5">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: MOTION_EASE }}
                className="overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)]"
                style={{ boxShadow: "var(--cs-shadow-card)" }}
              >
                <SmartImage
                  src={heroSecondary.url}
                  alt={heroSecondary.alt}
                  source={heroSecondary.source}
                  fallbackLabel="Floral Mandap Ceremony"
                  aspectClassName="aspect-[16/10]"
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14, ease: MOTION_EASE }}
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
              </motion.div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cs-border)] pt-5 text-[12px] text-[var(--cs-muted-text)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[var(--cs-primary)]" strokeWidth={1.9} />
            Phone OTP ready for Supabase Auth
          </span>
          <span>Temporary demo photography · see README</span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="relative z-10 flex flex-1 flex-col justify-between p-5 sm:p-8 lg:p-10">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="lg:hidden">
            <ChitraSetuLogo size="md" showTagline />
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            {hydrated && user ? (
              <Button variant="secondary" size="sm" onClick={() => router.push("/dashboard")}>
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === "light" ? (
                  <motion.span
                    key="moon"
                    initial={{ rotate: -60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 60, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Moon className="h-4 w-4" strokeWidth={1.9} />
                  </motion.span>
                ) : (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 60, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="h-4 w-4" strokeWidth={1.9} />
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </div>
        </div>

        {/* Center Auth Card */}
        <div className="mx-auto my-8 w-full max-w-[440px]">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: MOTION_EASE }}
            className="overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-6 sm:p-7"
            style={{ boxShadow: "var(--cs-shadow-card-hover)" }}
          >
            {/* Persistent Environment Status indicator */}
            <div className="mb-5 flex items-center justify-between gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,transparent)] px-3 py-2 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cs-text)]">
                {supabaseReady ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--cs-success)]" strokeWidth={2} />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--cs-warning)]" strokeWidth={2} />
                )}
                {supabaseReady ? "SUPABASE AUTH" : "SETUP REQUIRED"}
              </span>
              <span className="text-[var(--cs-muted-text)]">
                {supabaseReady ? "OTP & password active" : "Local dev preview · no real SMS"}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {step === "entry" ? (
                <motion.div
                  key="step-entry"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                >
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                    Sign in to {BRAND.name}
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-5 text-[var(--cs-muted-text)]">
                    {method === "phone"
                      ? "Enter your studio mobile number to continue or create a new workspace."
                      : "Enter your studio email address to continue or create a new workspace."}
                  </p>

                  {/* Primary Phone / Secondary Email switcher */}
                  <div
                    role="tablist"
                    aria-label="Authentication method"
                    className="mt-5 grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-1"
                  >
                    {(["phone", "email"] as const).map((tab) => {
                      const active = method === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setMethod(tab);
                            setError(null);
                          }}
                          className={cn(
                            "relative inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium transition-colors",
                            active ? "text-[var(--cs-text)]" : "text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId="auth-method-pill"
                              transition={{ duration: 0.22, ease: MOTION_EASE }}
                              className="absolute inset-0 rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-surface)]"
                              style={{ boxShadow: "var(--cs-shadow-card)" }}
                            />
                          ) : null}
                          <span className="relative z-10 inline-flex items-center gap-1.5">
                            {tab === "phone" ? (
                              <>
                                <Phone className="h-3.5 w-3.5" strokeWidth={2} />
                                Phone OTP
                              </>
                            ) : (
                              <>
                                <Mail className="h-3.5 w-3.5" strokeWidth={2} />
                                Email OTP
                              </>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <form onSubmit={handleRequestOtp} className="mt-5 space-y-4" noValidate>
                    {method === "phone" ? (
                      <div>
                        <label
                          htmlFor="auth-phone-input"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                        >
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
                        <label
                          htmlFor="auth-email-input"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                        >
                          Studio email address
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

                    {/* OTP vs Password switcher */}
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSignInMode("otp");
                            setError(null);
                          }}
                          className={cn(
                            "cursor-pointer rounded-[6px] px-2.5 py-1 font-medium transition-colors",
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
                            "inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2.5 py-1 font-medium transition-colors",
                            signInMode === "password"
                              ? "bg-[var(--cs-surface)] text-[var(--cs-primary)] shadow-sm"
                              : "text-[var(--cs-muted-text)]"
                          )}
                        >
                          <KeyRound className="h-3 w-3" />
                          Password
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
                        <label
                          htmlFor="auth-password-input"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                        >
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
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    <AnimatePresence>
                      {error ? (
                        <motion.p
                          role="alert"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="flex items-start gap-1.5 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--cs-danger)_9%,transparent)] px-3 py-2 text-[12.5px] text-[var(--cs-danger)]"
                        >
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{error}</span>
                        </motion.p>
                      ) : null}
                    </AnimatePresence>

                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      {loading
                        ? signInMode === "password"
                          ? "Signing in..."
                          : "Preparing OTP..."
                        : signInMode === "password"
                          ? "Sign in with Password"
                          : "Continue with OTP"}
                      {!loading ? <ArrowRight className="h-4 w-4" strokeWidth={2} /> : null}
                    </Button>
                  </form>

                  {/* Demo helper autofill buttons */}
                  <div className="mt-5 border-t border-[var(--cs-border)] pt-4">
                    <p className="mb-2.5 text-[11.5px] font-medium text-[var(--cs-muted-text)]">
                      Quick fill for local preview
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={fillExistingDemo}
                        className="cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-3 py-2 text-left text-[12px] transition-colors hover:border-[var(--cs-primary)]"
                      >
                        <span className="block font-medium text-[var(--cs-text)]">Existing user</span>
                        <span className="block text-[11px] text-[var(--cs-muted-text)]">
                          Direct to dashboard
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={fillNewDemo}
                        className="cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-3 py-2 text-left text-[12px] transition-colors hover:border-[var(--cs-primary)]"
                      >
                        <span className="block font-medium text-[var(--cs-text)]">New studio</span>
                        <span className="block text-[11px] text-[var(--cs-muted-text)]">
                          Includes studio setup
                        </span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : null}

              {step === "verify" && challenge ? (
                <motion.div
                  key="step-verify"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStep("entry");
                      setError(null);
                    }}
                    className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] transition-colors hover:text-[var(--cs-text)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Edit {challenge.method === "phone" ? "mobile number" : "email address"}
                  </button>

                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                    Enter verification code
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-5 text-[var(--cs-muted-text)]">
                    Demo verification for{" "}
                    <span className="tabular-nums font-medium text-[var(--cs-text)]">
                      {challenge.displayTarget}
                    </span>
                    .{" "}
                    {challenge.isExistingUser ? (
                      <Badge variant="success" className="ml-1">
                        Existing studio
                      </Badge>
                    ) : (
                      <Badge variant="primary" className="ml-1">
                        New studio
                      </Badge>
                    )}
                  </p>

                  {/* Transparent session code display — never claims SMS was sent */}
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-primary)_30%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-primary)_8%,transparent)] px-3.5 py-2.5">
                    <div>
                      <p className="text-[11px] font-medium text-[var(--cs-muted-text)]">
                        Session demo code (no SMS/email sent)
                      </p>
                      <p className="tabular-nums text-[17px] font-semibold tracking-[0.22em] text-[var(--cs-primary)]">
                        {challenge.demoPreviewCode}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={copyDemoCode}>
                      <Copy className="h-3.5 w-3.5" />
                      Fill
                    </Button>
                  </div>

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

                    <AnimatePresence>
                      {error ? (
                        <motion.p
                          role="alert"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="flex items-start gap-1.5 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--cs-danger)_9%,transparent)] px-3 py-2 text-[12.5px] text-[var(--cs-danger)]"
                        >
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{error}</span>
                        </motion.p>
                      ) : null}
                    </AnimatePresence>

                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      {loading ? "Verifying..." : "Verify & Continue"}
                    </Button>
                  </form>

                  <div className="mt-4 flex items-center justify-between text-[12.5px]">
                    <span className="text-[var(--cs-muted-text)]">Need a fresh code?</span>
                    {countdown > 0 ? (
                      <span className="tabular-nums font-medium text-[var(--cs-muted-text)]">
                        Resend in {countdown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resending}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--cs-primary)] hover:underline disabled:opacity-50"
                      >
                        <RefreshCw className={cn("h-3.5 w-3.5", resending && "animate-spin")} />
                        Resend OTP
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : null}

              {step === "onboarding" && challenge ? (
                <motion.div
                  key="step-onboarding"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                >
                  <Badge variant="success" dot className="mb-3">
                    Number verified (Demo)
                  </Badge>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--cs-text)]">
                    Set up your studio
                  </h2>
                  <p className="mt-1 text-[13.5px] leading-5 text-[var(--cs-muted-text)]">
                    Tell us who you are so we can personalize your {BRAND.name} workspace.
                  </p>

                  <form onSubmit={handleOnboarding} className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="onboarding-fullname"
                        className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                      >
                        Full name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                        <Input
                          id="onboarding-fullname"
                          name="fullName"
                          placeholder="e.g. Aarav Mehta"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (error) setError(null);
                          }}
                          className="pl-10"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="onboarding-studio"
                        className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                      >
                        Studio or workspace name
                      </label>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                        <Input
                          id="onboarding-studio"
                          name="studioName"
                          placeholder="e.g. Velvet Frame Weddings"
                          value={studioName}
                          onChange={(e) => {
                            setStudioName(e.target.value);
                            if (error) setError(null);
                          }}
                          className="pl-10"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {error ? (
                      <p
                        role="alert"
                        className="flex items-start gap-1.5 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--cs-danger)_9%,transparent)] px-3 py-2 text-[12.5px] text-[var(--cs-danger)]"
                      >
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{error}</span>
                      </p>
                    ) : null}

                    <Button type="submit" size="lg" className="w-full" loading={loading}>
                      {loading ? "Creating workspace..." : "Create Studio Workspace"}
                      {!loading ? <ArrowRight className="h-4 w-4" /> : null}
                    </Button>
                  </form>
                </motion.div>
              ) : null}

              {step === "forgot" ? (
                <motion.div
                  key="step-forgot"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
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
                  <h2 className="text-[21px] font-semibold text-[var(--cs-text)]">Reset your password</h2>
                  <p className="mt-1 text-[13px] leading-5 text-[var(--cs-muted-text)]">
                    Enter your verified email address to receive a secure password reset link via Global SMTP / Supabase Auth.
                  </p>
                  <form onSubmit={handleForgotPassword} className="mt-5 space-y-4">
                    <Input
                      id="forgot-email-input"
                      name="forgotEmail"
                      type="email"
                      placeholder="name@yourstudio.com"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (error) setError(null);
                      }}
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
                  key="step-success"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.28, ease: MOTION_EASE }}
                  className="flex flex-col items-center py-6 text-center"
                >
                  <motion.div
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 20 }}
                    className="cs-tint-success mb-4 flex h-14 w-14 items-center justify-center rounded-full"
                  >
                    <CheckCircle2 className="h-7 w-7" strokeWidth={2} />
                  </motion.div>
                  <h2 className="text-[20px] font-semibold text-[var(--cs-text)]">All set</h2>
                  <p className="mt-1.5 text-[13.5px] text-[var(--cs-muted-text)]">{successMessage}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>

          <div className="mt-5 flex flex-col items-center gap-2 text-center text-[12px] leading-5 text-[var(--cs-muted-text)]">
            <p>
              Real SMS OTP, password login, and Global SMTP require Supabase credentials in{" "}
              <code className="rounded bg-[var(--cs-surface)] px-1.5 py-0.5 text-[11px]">.env.local</code>.
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-primary)]"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Platform Super Admin Console
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--cs-muted-text)]">
          <span>
            {BRAND.name} · {BRAND.tagline}
          </span>
          <span>ChitraSetu · Phase 3 Production Foundation</span>
        </div>
      </main>
    </div>
  );
}
