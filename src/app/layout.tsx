import type { Metadata, Viewport } from "next";
import { Figtree, Tenor_Sans } from "next/font/google";
import { studio } from "@/content/studio";
import "./globals.css";

const display = Tenor_Sans({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = {
  metadataBase: new URL(studio.url),
  title: "AfterHours Labs: useful apps, made after the day job",
  description: studio.description,
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#15142b" };

// Runs before the first paint, so the page never flashes from one layout to the other.
const LIVE = `if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.setAttribute("data-live","");history.scrollRestoration="manual"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LIVE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
