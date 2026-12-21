import type { Metadata } from "next";
import "@fontsource-variable/inter";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChitraSetu — Photographer Studio Dashboard",
  description:
    "ChitraSetu — Every Face, Every Memory. Multi-tenant photography SaaS frontend foundation and photographer dashboard (Demo Mode).",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem("chitrasetu_theme_v1");
    if (saved === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
