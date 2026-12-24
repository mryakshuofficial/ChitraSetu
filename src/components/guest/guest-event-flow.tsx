"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Heart,
  Images,
  Info,
  Loader2,
  MapPin,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  User,
  UserX,
  VideoOff,
  X,
} from "lucide-react";
import { ChitraSetuLogo } from "@/components/brand/chitrasetu-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/ui/smart-image";
import {
  SmartFaceScanLoader,
  type ScanLoaderPhase,
} from "@/components/guest/smart-face-scan-loader";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import type {
  EventFunctionItem,
  EventLifecycleStatus,
  EventPrivacyMode,
  EventType,
} from "@/lib/events/event-types";
import {
  GUEST_CONSENT_VERSION,
  GUEST_PRIVACY_POINTS,
  isGuestGoogleOAuthConfigured,
} from "@/lib/guest/guest-config";
import type { ConfidenceBand } from "@/lib/face/face-math";
import { MOTION_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

type GuestStep = "landing" | "consent" | "selfie" | "results";

interface PublicEventData {
  id: string;
  slug: string;
  title: string;
  eventType: EventType;
  date: string;
  venueCity: string;
  clientNames: string;
  description: string;
  coverPhotoUrl: string;
  privacyMode: EventPrivacyMode;
  status: EventLifecycleStatus;
  publishedPhotoCount: number;
  indexedFaceCount: number;
  functions: EventFunctionItem[];
}

interface MatchedPhotoItem {
  photoId: string;
  filename: string;
  functionName: string;
  confidenceBand?: ConfidenceBand;
  url: string;
}

interface GuestEventFlowProps {
  slug: string;
}

const BAND_LABEL: Record<
  ConfidenceBand,
  { label: string; variant: "success" | "primary" | "neutral" }
> = {
  high: { label: "Strong match", variant: "success" },
  medium: { label: "Likely match", variant: "primary" },
  low: { label: "Possible match", variant: "neutral" },
};

export function GuestEventFlow({ slug }: GuestEventFlowProps) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const selfieFileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<GuestStep>("landing");
  const [displayName, setDisplayName] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [submittingConsent, setSubmittingConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [googleNoticeOpen, setGoogleNoticeOpen] = useState(false);
  const [activeGuest, setActiveGuest] = useState<{ id: string; displayName: string } | null>(null);

  const [cameraState, setCameraState] = useState<
    "idle" | "requesting" | "live" | "denied" | "unavailable" | "insecure"
  >("idle");
  const [selfieDataUrl, setSelfieDataUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState<ScanLoaderPhase>("models");
  const [scanError, setScanError] = useState<string | null>(null);

  const [results, setResults] = useState<MatchedPhotoItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<MatchedPhotoItem | null>(null);

  const [eventData, setEventData] = useState<PublicEventData | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const isInsecureOrigin = useMemo(() => {
    if (typeof window === "undefined") return false;
    return (
      !window.isSecureContext &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    );
  }, []);

  const loadEvent = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingEvent(true);
      setEventError(null);
      try {
        const res = await fetch(`/api/guest/${encodeURIComponent(slug)}`, { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (!silent) setEventData(null);
          setEventError(json.error ?? "This event QR link is unavailable or revoked.");
          return;
        }
        const ev = json.event;
        setEventData({
          id: ev.id,
          slug: ev.slug,
          title: ev.title,
          eventType: ev.eventType,
          date: ev.date ?? "",
          venueCity: ev.venueCity ?? "",
          clientNames: ev.clientNames ?? "",
          description: ev.description ?? "",
          coverPhotoUrl: ev.coverPhotoUrl ?? "",
          privacyMode: ev.privacyMode,
          status: ev.status,
          publishedPhotoCount: Number(ev.publishedPhotoCount ?? 0),
          indexedFaceCount: Number(ev.indexedFaceCount ?? 0),
          functions: (ev.functions ?? []).map(
            (f: { id: string; name: string; function_date: string | null }) => ({
              id: f.id,
              name: f.name,
              date: f.function_date ?? ev.date ?? "",
              photoCount: 0,
            })
          ),
        });
        if (json.activeGuest?.id) {
          setActiveGuest(json.activeGuest);
          setDisplayName(json.activeGuest.displayName ?? "");
        }
      } catch {
        if (!silent) {
          setEventError(
            "Could not reach the server. Make sure your device is on the same Wi-Fi network."
          );
        }
      } finally {
        if (!silent) setLoadingEvent(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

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

  const handleContinueFromConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < 2) {
      setFormError("Please enter your display name (at least 2 characters).");
      return;
    }
    if (!consentChecked || !eventData) {
      setFormError("Please review and check the explicit consent box before continuing.");
      return;
    }

    setSubmittingConsent(true);
    try {
      const res = await fetch(`/api/guest/${encodeURIComponent(eventData.slug)}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          consentGranted: true,
          policyVersion: GUEST_CONSENT_VERSION,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(json.error ?? "Could not save your consent. Please try again.");
        return;
      }
      setActiveGuest({
        id: json.guestId,
        displayName: json.displayName ?? displayName.trim(),
      });
      void loadEvent(true);
      setStep("selfie");
    } catch {
      setFormError("Network error while saving consent. Please retry.");
    } finally {
      setSubmittingConsent(false);
    }
  };

  const handleGoogleSignInClick = () => {
    setGoogleNoticeOpen(true);
  };

  const requestCamera = async () => {
    setScanError(null);
    if (
      typeof window !== "undefined" &&
      !window.isSecureContext &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      setCameraState("insecure");
      return;
    }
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
    const size = Math.min(video.videoWidth || 640, video.videoHeight || 640);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sx = ((video.videoWidth || size) - size) / 2;
    const sy = ((video.videoHeight || size) - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);
    setSelfieDataUrl(canvas.toDataURL("image/jpeg", 0.9));
    setScanError(null);
    stopCamera();
    setCameraState("idle");
  };

  const handleSelfieUploadFallback = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        variant: "error",
        title: "Invalid image",
        description: "Please pick a JPG, PNG, or WebP photo.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        stopCamera();
        setCameraState("idle");
        setScanError(null);
        setSelfieDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleScanSelfieAndMatch = async () => {
    if (!selfieDataUrl || !eventData) return;
    setScanning(true);
    setScanError(null);
    setScanPhase("models");

    try {
      const { ensureFaceModelsLoaded, extractSelfieDescriptor } = await import(
        "@/lib/face/face-client"
      );
      await ensureFaceModelsLoaded();

      setScanPhase("detecting");
      const { descriptor, descriptors } = await extractSelfieDescriptor(selfieDataUrl);

      setScanPhase("matching");
      const res = await fetch(`/api/guest/${encodeURIComponent(eventData.slug)}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descriptor, descriptors }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setActiveGuest(null);
          setStep("consent");
        }
        throw new Error(json.error ?? "Face match request failed.");
      }

      setScanPhase("finalizing");
      await new Promise((resolve) => window.setTimeout(resolve, 420));

      setEventData((prev) =>
        prev
          ? {
              ...prev,
              publishedPhotoCount: Number(json.publishedPhotoCount ?? prev.publishedPhotoCount),
              indexedFaceCount: Number(json.indexedFaceCount ?? prev.indexedFaceCount),
            }
          : prev
      );
      setResults(json.matches ?? []);
      setSelfieDataUrl(null);
      setStep("results");
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : "Could not scan selfie. Please retake in clear lighting."
      );
    } finally {
      setScanning(false);
    }
  };

  const handleRejectMatch = async (photoId: string) => {
    if (!eventData) return;
    setResults((prev) => prev.filter((item) => item.photoId !== photoId));
    if (lightboxPhoto?.photoId === photoId) setLightboxPhoto(null);
    await fetch(
      `/api/guest/${encodeURIComponent(eventData.slug)}/matches/${encodeURIComponent(photoId)}/reject`,
      { method: "POST" }
    ).catch(() => {});
    toast({
      variant: "info",
      title: "Removed from your gallery",
      description: "This photo will not appear again in your matches.",
    });
  };

  const handleDownload = async (photo: MatchedPhotoItem) => {
    try {
      const res = await fetch(photo.url);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = photo.filename || "chitrasetu-photo.jpg";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
    } catch {
      window.open(photo.url, "_blank", "noopener,noreferrer");
    }
  };

  const toggleFav = (id: string) => {
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (loadingEvent) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--cs-bg)] p-6 text-[13.5px] text-[var(--cs-muted-text)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--cs-primary)]" />
        Loading event gallery...
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--cs-bg)] p-6 text-center text-[var(--cs-text)]">
        <ChitraSetuLogo size="lg" showTagline />
        <Card className="mt-6 max-w-[420px] p-6">
          <h1 className="text-[19px] font-semibold">Event link not found</h1>
          <p className="mt-2 text-[13px] leading-5 text-[var(--cs-muted-text)]">
            {eventError ??
              "This event QR link is unavailable or revoked. Ask your photographer to verify the QR code."}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void loadEvent()}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cs-bg)] text-[var(--cs-text)]">
      <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_94%,transparent)] px-4 backdrop-blur-md">
        <ChitraSetuLogo size="sm" />
        <div className="flex items-center gap-2">
          <Badge variant="primary">Guest Access</Badge>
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

      <main className="mx-auto w-full max-w-[560px] flex-1 px-4 py-6 sm:max-w-[700px]">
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
                    src={eventData.coverPhotoUrl}
                    alt={eventData.title}
                    fallbackLabel={eventData.title}
                    aspectClassName="aspect-[16/10]"
                    priority
                  />
                  <div className="absolute top-3 left-3 rounded-full border border-[var(--cs-border)] bg-[color-mix(in_srgb,var(--cs-surface)_92%,transparent)] shadow-sm backdrop-blur-sm">
                    <Badge variant="primary">{eventData.eventType}</Badge>
                  </div>
                </div>

                <div className="space-y-4 p-5 text-center sm:p-6">
                  <div>
                    <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--cs-text)] sm:text-[26px]">
                      {eventData.title}
                    </h1>
                    {eventData.clientNames ? (
                      <p className="mt-1 text-[14px] font-medium text-[var(--cs-primary)]">
                        {eventData.clientNames}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-[var(--cs-muted-text)]">
                    {eventData.date ? (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> {eventData.date}
                      </span>
                    ) : null}
                    {eventData.venueCity ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {eventData.venueCity}
                      </span>
                    ) : null}
                  </div>

                  {eventData.description ? (
                    <p className="mx-auto max-w-[460px] text-[13px] leading-5 text-[var(--cs-muted-text)]">
                      {eventData.description}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap justify-center gap-1.5">
                    {eventData.functions.map((fn) => (
                      <Badge key={fn.id} variant="neutral">
                        {fn.name}
                      </Badge>
                    ))}
                  </div>

                  <Button
                    size="lg"
                    className="mt-2 w-full"
                    onClick={() => {
                      void loadEvent(true);
                      setStep(activeGuest ? "selfie" : "consent");
                    }}
                  >
                    <Camera className="h-4 w-4" />
                    {activeGuest ? "Scan Selfie for My Photos" : "Find My Photos"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  <p className="text-[11.5px] text-[var(--cs-muted-text)]">
                    Private selfie matching — you only see and download your own photos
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
                      Guest Profile &amp; Privacy Consent
                    </h2>
                    <p className="text-[12px] text-[var(--cs-muted-text)]">
                      Consent version: {GUEST_CONSENT_VERSION}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2 rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5 text-[12.5px] leading-5 text-[var(--cs-muted-text)]">
                  {GUEST_PRIVACY_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cs-success)]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {isGuestGoogleOAuthConfigured() ? (
                  <div className="mt-4">
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      onClick={handleGoogleSignInClick}
                    >
                      Continue with Google
                    </Button>
                    {googleNoticeOpen ? (
                      <div className="mt-2.5 flex items-start gap-2 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3 text-[12px] text-[var(--cs-text)]">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-primary)]" />
                        <p>Enter your display name below to continue directly to selfie scan.</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <form onSubmit={handleContinueFromConsent} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="guest-display-name"
                      className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]"
                    >
                      Your name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--cs-muted-text)]" />
                      <Input
                        id="guest-display-name"
                        name="guestDisplayName"
                        placeholder="e.g. Yash"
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
                      I consent to providing a temporary selfie solely to find my own photos in this
                      event gallery.
                    </span>
                  </label>

                  {formError ? (
                    <p role="alert" className="cs-tint-danger rounded-[10px] px-3 py-2 text-[12.5px]">
                      {formError}
                    </p>
                  ) : null}

                  <Button type="submit" size="lg" className="w-full" loading={submittingConsent}>
                    Continue to Selfie Scan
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
              {!scanning ? (
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setCameraState("idle");
                    setStep("landing");
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to event
                </button>
              ) : null}

              <Card className="p-5 sm:p-6">
                {scanning && selfieDataUrl ? (
                  <SmartFaceScanLoader
                    selfieUrl={selfieDataUrl}
                    phase={scanPhase}
                    indexedFaceCount={eventData.indexedFaceCount}
                    eventTitle={eventData.title}
                  />
                ) : (
                  <>
                    <div className="mb-4 text-center">
                      <Badge variant="primary" className="mb-2">
                        Guest: {activeGuest?.displayName ?? displayName}
                      </Badge>
                      <h2 className="text-[20px] font-semibold text-[var(--cs-text)]">
                        Take or upload a clear selfie
                      </h2>
                      <p className="mt-1 text-[13px] text-[var(--cs-muted-text)]">
                        Look directly at the camera in good lighting so we can find all your photos in{" "}
                        {eventData.title}.
                      </p>
                    </div>

                    {isInsecureOrigin && !selfieDataUrl ? (
                      <div className="mb-4 flex items-start gap-2.5 rounded-[12px] border border-[color-mix(in_srgb,var(--cs-warning)_36%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-warning)_10%,var(--cs-surface))] p-3 text-[12px] text-[var(--cs-text)]">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cs-warning)]" />
                        <p>
                          Mobile browsers require <strong>HTTPS</strong> for live in-page camera
                          previews. Tap <strong>Take / Upload Selfie</strong> below to open your
                          phone&apos;s camera directly.
                        </p>
                      </div>
                    ) : null}

                    {/* Camera / Preview Frame */}
                    <div className="relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-[22px] border-2 border-dashed border-[var(--cs-border)] bg-[var(--cs-surface-muted)]">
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
                      ) : cameraState === "denied" ||
                        cameraState === "unavailable" ||
                        cameraState === "insecure" ? (
                        <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                          <div className="cs-tint-warning mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                            <VideoOff className="h-6 w-6" />
                          </div>
                          <p className="text-[13.5px] font-semibold text-[var(--cs-text)]">
                            {cameraState === "insecure"
                              ? "Use phone camera button below"
                              : cameraState === "denied"
                                ? "Camera permission denied"
                                : "Live camera unavailable"}
                          </p>
                          <p className="mt-1 text-[12px] text-[var(--cs-muted-text)]">
                            {cameraState === "insecure"
                              ? "Tap 'Take / Upload Selfie' to capture directly on this HTTP connection."
                              : "Allow camera permission or upload a clear selfie photo below."}
                          </p>
                        </div>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                          <div className="cs-tint-primary mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                            <Camera className="h-6 w-6" />
                          </div>
                          <p className="text-[13px] font-medium text-[var(--cs-text)]">
                            {isInsecureOrigin
                              ? "Tap 'Take / Upload Selfie' below"
                              : "Camera activates only when you click Open Camera"}
                          </p>
                        </div>
                      )}
                      <canvas ref={canvasRef} className="hidden" />
                    </div>

                    {scanError ? (
                      <p
                        role="alert"
                        className="cs-tint-danger mt-4 rounded-[10px] px-3 py-2 text-center text-[12.5px]"
                      >
                        {scanError}
                      </p>
                    ) : null}

                    {/* Controls */}
                    <div className="mt-5 space-y-2.5">
                      {selfieDataUrl ? (
                        <div className="grid grid-cols-2 gap-2.5">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setSelfieDataUrl(null);
                              setScanError(null);
                              if (isInsecureOrigin) {
                                selfieFileRef.current?.click();
                              } else {
                                void requestCamera();
                              }
                            }}
                          >
                            <RefreshCw className="h-4 w-4" /> Retake
                          </Button>
                          <Button onClick={() => void handleScanSelfieAndMatch()}>
                            <Sparkles className="h-4 w-4" /> Find My Photos
                          </Button>
                        </div>
                      ) : cameraState === "live" ? (
                        <Button size="lg" className="w-full" onClick={captureSelfie}>
                          <Camera className="h-4 w-4" /> Capture Selfie
                        </Button>
                      ) : (
                        <>
                          {isInsecureOrigin ? (
                            <Button
                              size="lg"
                              className="w-full"
                              onClick={() => selfieFileRef.current?.click()}
                            >
                              <Camera className="h-4 w-4" /> Take / Upload Selfie
                            </Button>
                          ) : (
                            <>
                              <Button
                                size="lg"
                                className="w-full"
                                loading={cameraState === "requesting"}
                                onClick={() => void requestCamera()}
                              >
                                <Camera className="h-4 w-4" />
                                {cameraState === "requesting"
                                  ? "Requesting camera..."
                                  : "Open Camera"}
                              </Button>
                              <Button
                                variant="secondary"
                                className="w-full"
                                onClick={() => selfieFileRef.current?.click()}
                              >
                                <Upload className="h-4 w-4" /> Upload Selfie
                              </Button>
                            </>
                          )}
                        </>
                      )}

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
                  </>
                )}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[19px] font-semibold text-[var(--cs-text)]">
                    {activeGuest?.displayName
                      ? `${activeGuest.displayName}'s Matched Photos`
                      : "Your Matched Photos"}
                  </h2>
                  <p className="text-[12.5px] text-[var(--cs-muted-text)]">
                    {results.length} photo(s) found · {favoriteIds.length} favorited
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setStep("selfie")}>
                  <Camera className="h-3.5 w-3.5" /> Rescan Selfie
                </Button>
              </div>

              {results.length === 0 ? (
                <Card className="p-8 text-center">
                  <div className="cs-tint-primary mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                    {eventData.publishedPhotoCount === 0 ? (
                      <Images className="h-6 w-6" />
                    ) : (
                      <Sparkles className="h-6 w-6" />
                    )}
                  </div>
                  <h3 className="text-[16px] font-semibold text-[var(--cs-text)]">
                    {eventData.publishedPhotoCount === 0
                      ? "No photos uploaded yet"
                      : eventData.indexedFaceCount === 0
                        ? "Photos are waiting for face indexing"
                        : "No matching photos found yet"}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-[380px] text-[13px] leading-5 text-[var(--cs-muted-text)]">
                    {eventData.publishedPhotoCount === 0
                      ? `Your photographer hasn't uploaded photos for ${eventData.title} yet. Check back shortly!`
                      : eventData.indexedFaceCount === 0
                        ? `${eventData.publishedPhotoCount} photo(s) are uploaded. Once the studio finishes scanning faces, your selfie matches will appear here.`
                        : "Try rescanning with a bright, front-facing selfie (without sunglasses or heavy shadows)."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <Button size="sm" onClick={() => setStep("selfie")}>
                      <Camera className="h-3.5 w-3.5" /> Try Another Selfie
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {results.map((photo) => {
                    const fav = favoriteIds.includes(photo.photoId);
                    return (
                      <Card key={photo.photoId} className="overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="relative block w-full cursor-pointer"
                        >
                          <SmartImage
                            src={photo.url}
                            alt={photo.filename}
                            aspectClassName="aspect-[4/3]"
                          />
                          {photo.confidenceBand ? (
                            <span className="absolute top-2 left-2">
                              <Badge variant={BAND_LABEL[photo.confidenceBand].variant}>
                                {BAND_LABEL[photo.confidenceBand].label}
                              </Badge>
                            </span>
                          ) : null}
                        </button>
                        <div className="flex items-center justify-between gap-1 p-2">
                          <span className="truncate text-[11.5px] text-[var(--cs-muted-text)]">
                            {photo.functionName}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => toggleFav(photo.photoId)}
                              aria-label={fav ? "Remove favorite" : "Favorite photo"}
                              className="cursor-pointer rounded-[6px] p-1 hover:bg-[var(--cs-surface-muted)]"
                            >
                              <Heart
                                className={cn(
                                  "h-3.5 w-3.5",
                                  fav
                                    ? "fill-[var(--cs-danger)] text-[var(--cs-danger)]"
                                    : "text-[var(--cs-muted-text)]"
                                )}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectMatch(photo.photoId)}
                              aria-label="Not me"
                              title="Not me"
                              className="cursor-pointer rounded-[6px] p-1 text-[var(--cs-muted-text)] hover:bg-[var(--cs-surface-muted)] hover:text-[var(--cs-danger)]"
                            >
                              <UserX className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDownload(photo)}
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
              )}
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
              <SmartImage
                src={lightboxPhoto.url}
                alt={lightboxPhoto.filename}
                aspectClassName="aspect-[16/10]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-[var(--cs-text)]">
                    {lightboxPhoto.filename}
                  </p>
                  <p className="text-[12px] text-[var(--cs-muted-text)]">
                    {lightboxPhoto.functionName}
                    {lightboxPhoto.confidenceBand
                      ? ` · ${BAND_LABEL[lightboxPhoto.confidenceBand].label}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleRejectMatch(lightboxPhoto.photoId)}
                  >
                    <UserX className="h-4 w-4" /> Not me
                  </Button>
                  <Button size="sm" onClick={() => void handleDownload(lightboxPhoto)}>
                    <Download className="h-4 w-4" /> Download
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <footer className="border-t border-[var(--cs-border)] px-4 py-4 text-center text-[11.5px] text-[var(--cs-muted-text)]">
        Powered by ChitraSetu · Every Face, Every Memory.
      </footer>
    </div>
  );
}
