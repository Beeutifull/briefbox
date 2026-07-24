import type { Metadata } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Switzer — premium neo-grotesk (same as the stacked_ landing). Self-hosted
// woff2; big headings sit at 400–500, elegance comes from size not weight.
const switzer = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [
    { path: "./fonts/switzer-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/switzer-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/switzer-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/switzer-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/switzer-700.woff2", weight: "700", style: "normal" },
  ],
});

// JetBrains Mono — labels, wordmark, CTA, raw-request voice.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Briefbox — clean briefs from messy client requests",
  description:
    "Clients send requests through your public link; Briefbox turns them into a structured brief ready to work from.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${switzer.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
