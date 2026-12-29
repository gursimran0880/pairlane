import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import { VIEW_SCRIPT } from "@/lib/view-script";
import "./globals.css";

const sans = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Pairlane: live coding interviews", template: "%s · Pairlane" },
  description: "Video, chat and a shared code editor in one browser tab.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ec" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1917" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading the headers renders every page per request, so its scripts carry a fresh CSP nonce.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // The script changes the class before React starts, so React must accept what it finds.
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} /></head>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
