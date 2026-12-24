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

// Some browser extensions write `bis_` attributes into the page before React starts, which React
// then reports as a hydration mismatch. Only needed while developing: visitors never see that warning.
const TIDY = `new MutationObserver(function(all){all.forEach(function(m){if(m.attributeName.indexOf("bis_")===0)m.target.removeAttribute(m.attributeName)})}).observe(document,{subtree:true,attributes:true,attributeFilter:["bis_skin_checked","bis_register","bis_size","bis_id"]})`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: process.env.NODE_ENV === "development" ? `${LIVE};${TIDY}` : LIVE }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
