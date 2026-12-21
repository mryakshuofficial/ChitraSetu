"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Heart,
  Info,
  MapPin,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  VideoOff,
  X,
} from "lucide-react";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/ui/smart-image";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useTheme } from "@/components/providers/theme-provider";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  toPublicEventSnapshot,
  type GuestProfileRecord,
  type PhotoItem,
} from "@/lib/events/event-types";
import {
  GUEST_CONSENT_VERSION,
  GUEST_PRIVACY_POINTS,
  isGuestGoogleOAuthConfigured,
} from "@/lib/guest/guest-config";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

type GuestStep = "landing" | "consent" | "selfie" | "results";

interface GuestEventFlowProps {
  slug: string;
}

export function GuestEventFlow({ slug }: GuestEventFlowProps) {
  const { theme, toggleTheme } = useTheme();
  const {
    hydrated,
    getEventBySlug,
    photos,
    saveGuestProfile,
    deleteGuestProfile,
  } = useWorkspace();
  const { toast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const selfieFileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<GuestStep>("landing");
  const [displayName, setDisplayName] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [googleNoticeOpen, setGoogleNoticeOpen] = useState(false);
  const [activeProfile, setActiveProfile] = useState<GuestProfileRecord | null>(null);

  const [cameraState, setCameraState] = useState<"idle" | "requesting" | "live" | "denied" | "unavailable">("idle");
  const [selfieDataUrl, setSelfieDataUrl] = useState<string | null>(null); // In-memory only
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const rawEvent = getEventBySlug(slug);
  const publicEvent = useMemo(
    () => (rawEvent ? toPublicEventSnapshot(rawEvent) : null),
    [rawEvent]
  );

  // Mock sample matches only from non-hidden, non-archived event photos
  const demoMatches = useMemo(() => {
    if (!publicEvent) return [];
    return photos
      .filter((p) => p.eventId === publicEvent.id && !p.hidden && !p.archived)
      .slice(0, 6);
  }, [photos, publicEvent]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (cameraState === "live" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraState]);

  const handleContinueFromConsent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < 2) {
      setFormError("Please enter your display name (at least 2 characters).");
      return;
    }
    if (!consentChecked || !publicEvent) {
      setFormError("Please review and check the explicit consent box before continuing.");
      return;
    }

    const record = saveGuestProfile({
      eventId: publicEvent.id,
      eventSlug: publicEvent.slug,
      displayName: displayName.trim(),
      authProvider: "manual-demo",
      consentGranted: true,
      consentVersion: GUEST_CONSENT_VERSION,
      consentTimestamp: new Date().toISOString(),
    });
    setActiveProfile(record);
    setStep("selfie");
  };

  const handleGoogleSignInClick = () => {
    if (!isGuestGoogleOAuthConfigured()) {
      setGoogleNoticeOpen(true);
      return;
    }
    // TODO Phase 3: Trigger real server-verified Google OAuth sign-in
    setGoogleNoticeOpen(true);
  };

  const requestCamera = async () => {
    setCameraState("requesting");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraState("unavailable");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraState("live");
    } catch {
      setCameraState("denied");
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const size = Math.min(video.videoWidth || 480, video.videoHeight || 480);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sx = ((video.videoWidth || size) - size) / 2;
    const sy = ((video.videoHeight || size) - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setSelfieDataUrl(dataUrl);
    stopCamera();
    setCameraState("idle");
  };

  const handleSelfieUploadFallback = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ variant: "error", title: "Invalid image", description: "Please pick a JPG, PNG, or WebP photo." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        stopCamera();
        setCameraState("idle");
        setSelfieDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleWithdrawAndDelete = () => {
    stopCamera();
    setSelfieDataUrl(null);
    if (activeProfile) {
      deleteGuestProfile(activeProfile.id);
      setActiveProfile(null);
    }
    setConsentChecked(false);
    setDisplayName("");
    setFavoriteIds([]);
    setStep("landing");
    toast({
      variant: "info",
      title: "Consent withdrawn & profile deleted",
      description: "Your local guest record and in-memory selfie have been cleared.",
    });
  };

  const toggleFav = (id: string) => {
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--cs-bg)] p-6 text-[13.5px] text-[var(--cs-muted-text)]">
        Loading event gallery...
      </div>
    );
  }

  if (!publicEvent) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--cs-bg)] p-6 text-center text-[var(--cs-text)]">
        <ChitraSetuLogo size="lg" showTagline />
        <Card className="mt-6 max-w-[420px] p-6">
          <h1 className="text-[19px] font-semibold">Event link not found</h1>
          <p className="mt-2 text-[13px] leading-5 text-[var(--cs-muted-text)]">
            This guest QR link does not match an event in this browser&apos;s local demo store. Ask
            your photographer to verify the QR code.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cs-bg)] text-[var(--cs-text)]">
      {/* Minimal public guest header — zero studio dashboard chrome */}
      <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_94%,transparent)] px-4 backdrop-blur-md">
        <ChitraSetuLogo size="sm" />
        <div className="flex items-center gap-2">
          <Badge variant="warning">Guest Demo</Badge>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[9px] border border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[540px] flex-1 px-4 py-6 sm:max-w-[680px]">
        <AnimatePresence mode="wait" initial={false}>
          {step === "landing" ? (
            <motion.div
              key="guest-landing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: MOTION_EASE }}
              className="space-y-5"
            >
              <Card className="overflow-hidden">
                <div className="relative">
                  <SmartImage
                    src={publicEvent.coverImage.url}
                    alt={publicEvent.coverImage.alt}
                    source={publicEvent.coverImage.source}
                    fallbackLabel={publicEvent.title}
                    aspectClassName="aspect-[16/10]"
                    priority
                  />
                  <div className="absolute top-3 left-3 rounded-full border border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] shadow-sm backdrop-blur-sm">
                    <Badge variant="primary">{publicEvent.eventType}</Badge>
                  </div>
                </div>

                <div className="space-y-4 p-5 text-center sm:p-6">
                  <div>
                    <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--cs-text)] sm:text-[26px]">
                      {publicEvent.title}
                    </h1>
                    <p className="mt-1 text-[14px] font-medium text-[var(--cs-primary)]">
                      {publicEvent.clientNames}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-[var(--cs-muted-text)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {publicEvent.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {publicEvent.venueCity}
                    </span>
                  </div>

                  {publicEvent.description ? (
                    <p className="mx-auto max-w-[460px] text-[13px] leading-5 text-[var(--cs-muted-text)]">
                      {publicEvent.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap justify-center gap-1.5">
                    {publicEvent.functions.map((fn) => (
                      <Badge key={fn.id} variant="neutral">
                        {fn.name}
                      </Badge>
                    ))}
                  </div>

                  <Button size="lg" className="mt-2 w-full" onClick={() => setStep("consent")}>
                    <Camera className="h-4 w-4" />
                    Find My Photos
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  <p className="text-[11.5px] text-[var(--cs-muted-text)]">
                    No studio account required · Explicit consent shown before camera access
                  </p>
                </div>
              </Card>
            </motion.div>
          ) : null}

          {step === "consent" ? (
            <motion.div
              key="guest-consent"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="space-y-4"
            >
              <button
                type="button"
                onClick={() => setStep("landing")}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to event
              </button>

              <Card className="p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="cs-tint-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--cs-text)]">
                      Guest Profile & Privacy Consent
                    </h2>
                    <p className="text-[12px] text-[var(--cs-muted-text)]">
                      Consent version: {GUEST_CONSENT_VERSION}
                    </p>
                  </div>
                </div>

                {/* Privacy summary */}
                <ul className="space-y-2 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5 text-[12.5px] leading-5 text-[var(--cs-muted-text)]">
                  {GUEST_PRIVACY_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cs-success)]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {/* Optional Google OAuth slot (honestly unconfigured if no client ID) */}
                <div className="mt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={handleGoogleSignInClick}
                  >
                    Continue with Google
                    {!isGuestGoogleOAuthConfigured() ? (
                      <Badge variant="warning" className="ml-1">
                        Not Configured
                      </Badge>
                    ) : null}
                  </Button>
                  {googleNoticeOpen ? (
                    <div className="mt-2.5 flex items-start gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--cs-warning)_32%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_9%,transparent)] p-3 text-[12px] text-[var(--cs-text)]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
                      <p>
                        Google OAuth is not configured in this Phase 2 preview (no fake sign-in is
                        simulated and no tokens are stored). Enter your display name below to use the
                        transparent demo guest profile path.
                      </p>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={handleContinueFromConsent} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="guest-display-name"
                      className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                    >
                      Your display name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                      <Input
                        id="guest-display-name"
                        name="guestDisplayName"
                        placeholder="e.g. Ananya Joshi"
                        value={displayName}
                        onChange={(e) => {
                          setDisplayName(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-[var(--cs-border)] p-3 text-[12.5px] leading-5 text-[var(--cs-text)]">
                    <input
                      id="guest-consent-checkbox"
                      name="guestBiometricConsent"
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => {
                        setConsentChecked(e.target.checked);
                        if (formError) setFormError(null);
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--cs-primary)]"
                    />
                    <span>
                      I agree to provide a temporary selfie for this event demo preview and
                      understand that biometric matching is simulated (mock results only) until
                      Phase 3.
                    </span>
                  </label>

                  {formError ? (
                    <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
                      {formError}
                    </p>
                  ) : null}

                  <Button type="submit" size="lg" className="w-full">
                    Continue to Selfie Capture
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              </Card>
            </motion.div>
          ) : null}

          {step === "selfie" ? (
            <motion.div
              key="guest-selfie"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="space-y-4"
            >
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setCameraState("idle");
                  setStep("consent");
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to consent
              </button>

              <Card className="p-5 sm:p-6">
                <div className="mb-4 text-center">
                  <Badge variant="primary" className="mb-2">
                    Guest: {activeProfile?.displayName ?? displayName}
                  </Badge>
                  <h2 className="text-[20px] font-semibold text-[var(--cs-text)]">Take a quick selfie</h2>
                  <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
                    Your selfie stays in browser memory only and is cleared when you leave or delete your profile.
                  </p>
                </div>

                {/* Camera / Preview Frame */}
                <div className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-[20px] border-2 border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)]">
                  {selfieDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={selfieDataUrl}
                      alt="Your captured preview selfie"
                      className="h-full w-full object-cover"
                    />
                  ) : cameraState === "live" ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  ) : cameraState === "denied" || cameraState === "unavailable" ? (
                    <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                      <div className="cs-tint-danger mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                        <VideoOff className="h-6 w-6" />
                      </div>
                      <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">
                        {cameraState === "denied" ? "Camera permission denied" : "Camera unavailable"}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--cs-muted-text)]">
                        Allow camera permission in your browser settings or upload a selfie photo below.
                      </p>
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                      <div className="cs-tint-primary mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                        <Camera className="h-6 w-6" />
                      </div>
                      <p className="text-[13px] font-medium text-[var(--cs-text)]">
                        Camera activates only when you click Open Camera
                      </p>
                    </div>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>

                {/* Controls */}
                <div className="mt-5 space-y-2.5">
                  {!selfieDataUrl && cameraState !== "live" ? (
                    <Button
                      size="lg"
                      className="w-full"
                      loading={cameraState === "requesting"}
                      onClick={() => void requestCamera()}
                    >
                      <Camera className="h-4 w-4" />
                      {cameraState === "requesting" ? "Requesting camera..." : "Open Camera"}
                    </Button>
                  ) : null}

                  {cameraState === "live" ? (
                    <Button size="lg" className="w-full" onClick={captureSelfie}>
                      <Camera className="h-4 w-4" /> Capture Selfie
                    </Button>
                  ) : null}

                  {selfieDataUrl ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSelfieDataUrl(null);
                          void requestCamera();
                        }}
                      >
                        <RefreshCw className="h-4 w-4" /> Retake
                      </Button>
                      <Button onClick={() => setStep("results")}>
                        View Demo Matches
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={() => selfieFileRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" /> Upload Selfie Fallback
                    </Button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStep("results")}
                    className="block w-full cursor-pointer pt-1 text-center text-[12px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-primary)]"
                  >
                    Skip selfie &amp; preview mock matches
                  </button>

                  <input
                    id="guest-selfie-upload"
                    name="guestSelfieUpload"
                    ref={selfieFileRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={(e) => {
                      handleSelfieUploadFallback(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </Card>
            </motion.div>
          ) : null}

          {step === "results" ? (
            <motion.div
              key="guest-results"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: MOTION_EASE }}
              className="space-y-4"
            >
              {/* Unmistakable DEMO RESULTS disclaimer */}
              <div className="flex items-start gap-2.5 rounded-[12px] border border-[color-mix(in_srgb,var(--cs-warning)_36%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_10%,var(--cs-surface))] p-3.5 text-[12.5px]">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
                <div>
                  <p className="font-semibold text-[var(--cs-text)]">
                    DEMO RESULTS — Mock face matches only
                  </p>
                  <p className="mt-0.5 text-[var(--cs-muted-text)]">
                    No real facial recognition ran. These are sample photos from {publicEvent.title} to
                    preview the personal guest gallery UI.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[19px] font-semibold text-[var(--cs-text)]">
                    {activeProfile?.displayName ? `${activeProfile.displayName}'s Gallery` : "Your Event Gallery"}
                  </h2>
                  <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                    {demoMatches.length} sample photo(s) · {favoriteIds.length} favorited
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5 text-[var(--cs-danger)]" />
                  Delete Profile
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {demoMatches.map((photo) => {
                  const fav = favoriteIds.includes(photo.id);
                  return (
                    <Card key={photo.id} className="overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        className="block w-full cursor-pointer"
                      >
                        <SmartImage
                          src={photo.url}
                          alt={photo.alt}
                          source={photo.source}
                          aspectClassName="aspect-[4/3]"
                        />
                      </button>
                      <div className="flex items-center justify-between gap-1 p-2">
                        <span className="truncate text-[11.5px] text-[var(--cs-muted-text)]">
                          {photo.functionName ?? "Event"}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleFav(photo.id)}
                            aria-label={fav ? "Remove favorite" : "Favorite photo"}
                            className="cursor-pointer rounded-[6px] p-1 hover:bg-[var(--cs-surface-muted)]"
                          >
                            <Heart
                              className={cn(
                                "h-3.5 w-3.5",
                                fav ? "fill-[var(--cs-danger)] text-[var(--cs-danger)]" : "text-[var(--cs-muted-text)]"
                              )}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              toast({
                                variant: "info",
                                title: "Download queued (Demo)",
                                description: "Signed download URLs will be connected in Phase 3.",
                              })
                            }
                            aria-label="Download photo"
                            className="cursor-pointer rounded-[6px] p-1 text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-primary)]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="cursor-pointer text-[12px] font-medium text-[var(--cs-danger)] hover:underline"
                >
                  Withdraw consent &amp; delete my guest profile
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxPhoto ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[color-mix(in_srgb,#101522_82%,transparent)] p-4 backdrop-blur-sm"
            onClick={() => setLightboxPhoto(null)}
          >
            <div
              className="relative w-full max-w-[680px] overflow-hidden rounded-[14px] border border-[var(--cs-border)] bg-[var(--cs-surface)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                className="absolute top-3 right-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--cs-surface)_90%,transparent)] text-[var(--cs-text)]"
              >
                <X className="h-4 w-4" />
              </button>
              <SmartImage src={lightboxPhoto.url} alt={lightboxPhoto.alt} aspectClassName="aspect-[16/10]" />
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-[var(--cs-text)]">
                    {lightboxPhoto.filename}
                  </p>
                  <p className="text-[12px] text-[var(--cs-muted-text)]">Demo match sample</p>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    toast({
                      variant: "info",
                      title: "Download requires Phase 3 signed URLs",
                    })
                  }
                >
                  <Download className="h-4 w-4" /> Download
                </Button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Withdraw consent & delete guest profile?"
        description="This permanently removes your local guest profile record, consent entry, favorites, and in-memory selfie from this browser."
        confirmLabel="Withdraw & Delete"
        destructive
        onConfirm={handleWithdrawAndDelete}
      />

      <footer className="border-t border-[var(--cs-border)] px-4 py-4 text-center text-[11.5px] text-[var(--cs-muted-text)]">
        Powered by ChitraSetu · Every Face, Every Memory. · Demo Preview
      </footer>
    </div>
  );
}
