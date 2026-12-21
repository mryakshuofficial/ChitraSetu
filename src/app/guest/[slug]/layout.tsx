import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "ChitraSetu — Guest Event Gallery",
  description: "Scan the event QR code and discover your event memories with ChitraSetu.",
};

export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
