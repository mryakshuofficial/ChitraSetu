"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, Printer, QrCode } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/providers/toast-provider";
import { EVENT_PRIVACY_LABELS, type StudioEvent } from "@/lib/events/event-types";
import { BRAND } from "@/lib/design-tokens";

interface EventQrPanelProps {
  event: StudioEvent;
}

export function EventQrPanel({ event }: EventQrPanelProps) {
  const { toast } = useToast();
  const [originBase, setOriginBase] = useState<string>(
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || ""
  );
  const [guestUrl, setGuestUrl] = useState(`/guest/${event.slug}`);
  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!originBase && typeof window !== "undefined") {
      setOriginBase(window.location.origin);
    }
  }, [originBase]);

  useEffect(() => {
    const cleanBase = (originBase || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");
    const fullUrl = `${cleanBase}/guest/${event.slug}`;
    setGuestUrl(fullUrl);

    QRCode.toDataURL(fullUrl, {
      width: 512,
      margin: 2,
      color: { dark: "#172033", light: "#FFFFFF" },
    })
      .then((url) => setPngDataUrl(url))
      .catch(() => setPngDataUrl(""));

    QRCode.toString(fullUrl, {
      type: "svg",
      width: 320,
      margin: 2,
      color: { dark: "#172033", light: "#FFFFFF" },
    })
      .then((svg) => setSvgMarkup(svg))
      .catch(() => setSvgMarkup(""));
  }, [event.slug, originBase]);

  const copyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(guestUrl).catch(() => {});
    }
    setCopied(true);
    toast({ variant: "success", title: "Guest link copied", description: guestUrl });
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement("a");
    a.href = pngDataUrl;
    a.download = `${event.slug}-qr.png`;
    a.click();
    toast({ variant: "success", title: "QR PNG downloaded", description: `${event.slug}-qr.png` });
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.slug}-qr.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ variant: "success", title: "QR SVG downloaded", description: `${event.slug}-qr.svg` });
  };

  const printQrCard = () => {
    if (!pngDataUrl) return;
    const win = window.open("", "_blank", "width=640,height=780");
    if (!win) {
      toast({ variant: "warning", title: "Popup blocked", description: "Allow popups to print the QR card." });
      return;
    }
    win.document.write(`
      <!doctype html>
      <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${BRAND.name} QR — ${event.title}</title>
        <style>
          body { font-family: Inter, system-ui, sans-serif; margin: 0; padding: 48px 24px; text-align: center; color: #172033; background: #fff; }
          .card { max-width: 420px; margin: 0 auto; border: 1px solid #E8EDF4; border-radius: 18px; padding: 36px 28px; }
          .brand { font-size: 20px; font-weight: 700; color: #2878E5; margin: 0 0 6px; }
          .tagline { font-size: 12px; color: #7B8495; margin: 0 0 24px; }
          h1 { font-size: 22px; margin: 0 0 6px; }
          .meta { font-size: 13px; color: #7B8495; margin: 0 0 24px; }
          img { width: 260px; height: 260px; border: 1px solid #E8EDF4; border-radius: 12px; padding: 8px; }
          .hint { font-size: 13px; margin: 20px 0 8px; font-weight: 600; }
          .url { font-size: 11px; color: #7B8495; word-break: break-all; }
          @media print { body { padding: 12px; } .card { border-color: #cbd5e1; } }
        </style>
      </head>
      <body>
        <div class="card">
          <p class="brand">${BRAND.name}</p>
          <p class="tagline">${BRAND.tagline}</p>
          <h1>${event.title}</h1>
          <p class="meta">${event.date} · ${event.venueCity}</p>
          <img src="${pngDataUrl}" alt="Event guest QR code" />
          <p class="hint">Scan to view your event photos</p>
          <p class="url">${guestUrl}</p>
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader>
          <div>
            <CardTitle>Scannable Event QR</CardTitle>
            <CardDescription>Points directly to the public guest gallery route</CardDescription>
          </div>
          <Badge variant="success" dot>
            Live QR
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="rounded-[14px] border border-[var(--cs-border)] bg-white p-4">
            {pngDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={pngDataUrl}
                alt={`QR code linking to guest page for ${event.title}`}
                className="h-[220px] w-[220px]"
              />
            ) : (
              <div className="flex h-[220px] w-[220px] flex-col items-center justify-center gap-2 text-[#7B8495]">
                <QrCode className="h-10 w-10" />
                <span className="text-[12px]">Generating QR...</span>
              </div>
            )}
          </div>

          <div className="grid w-full grid-cols-3 gap-2">
            <Button variant="secondary" size="sm" onClick={downloadPng} disabled={!pngDataUrl}>
              <Download className="h-3.5 w-3.5" />
              PNG
            </Button>
            <Button variant="secondary" size="sm" onClick={downloadSvg} disabled={!svgMarkup}>
              <Download className="h-3.5 w-3.5" />
              SVG
            </Button>
            <Button variant="secondary" size="sm" onClick={printQrCard} disabled={!pngDataUrl}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader>
          <div>
            <CardTitle>Guest Event Link & Access</CardTitle>
            <CardDescription>
              Guests never need a photographer account to open this public event link
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="event-qr-origin" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Base URL (use your Wi-Fi IP for mobile testing)
            </label>
            <input
              id="event-qr-origin"
              name="eventQrOrigin"
              value={originBase}
              onChange={(e) => setOriginBase(e.target.value)}
              placeholder="e.g. http://192.168.1.10:3000"
              className="tabular-nums h-9 w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[12.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="event-guest-url" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Public Guest URL
            </label>
            <div className="flex gap-2">
              <input
                id="event-guest-url"
                name="eventGuestUrl"
                readOnly
                value={guestUrl}
                className="tabular-nums h-10 flex-1 rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] px-3 text-[13px] text-[var(--cs-text)]"
              />
              <Button variant="secondary" onClick={copyLink}>
                {copied ? <Check className="h-4 w-4 text-[var(--cs-success)]" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5">
              <p className="text-[11.5px] font-medium text-[var(--cs-muted-text)]">Event Slug / ID</p>
              <p className="mt-1 break-all font-mono text-[12.5px] font-medium text-[var(--cs-text)]">
                {event.slug}
              </p>
            </div>
            <div className="rounded-[12px] border border-[var(--cs-border)] bg-[var(--cs-surface-muted)] p-3.5">
              <p className="text-[11.5px] font-medium text-[var(--cs-muted-text)]">Guest Privacy Mode</p>
              <p className="mt-1 text-[12.5px] font-medium text-[var(--cs-text)]">
                {EVENT_PRIVACY_LABELS[event.privacyMode].label}
              </p>
            </div>
          </div>

          <div className="rounded-[12px] border border-[color-mix(in_srgb,var(--cs-primary)_26%,var(--cs-border))] bg-[color-mix(in_srgb,var(--cs-primary)_7%,transparent)] p-4 text-[12.5px] leading-5 text-[var(--cs-text)]">
            This QR code points to this event&apos;s public guest route. When Supabase is connected,
            server-side access rules enforce QR enable/revocation state and short-lived signed gallery URLs.
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link href={`/guest/${event.slug}`}>
              <Button>
                <ExternalLink className="h-4 w-4" />
                Open Guest Landing Page
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
