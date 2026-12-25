import type { Metadata, Viewport } from "next";
import { Figtree, Tenor_Sans } from "next/font/google";
import { studio } from "@/content/studio";
import "./globals.css";

const display = Tenor_Sans({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text" });

const title = "AfterHours Labs: useful apps, made after the day job";

export const metadata: Metadata = {
  metadataBase: new URL(studio.url),
  title,
  description: studio.description,
  applicationName: studio.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: studio.name, locale: "en_IN", title, description: studio.description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#15142b" };

// Runs before the first paint, so the page never flashes from one layout to the other.
const LIVE = `if(!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement;d.setAttribute("data-live","");if(location.hash)d.setAttribute("data-arriving","");history.scrollRestoration="manual"}`;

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
