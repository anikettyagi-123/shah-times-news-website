import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "./globals.css";
import GoogleAnalytics from "@/components/GoogleAnalytics";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
    template: "%s | शाह टाइम्स",
  },
  description: "पश्चिमी उत्तर प्रदेश की हिंदी समाचार आवाज़। मुजफ्फरनगर, उत्तर प्रदेश, देश, राजनीति, शिक्षा, कृषि, व्यापार, खेल और जनहित की खबरें।",
  applicationName: "शाह टाइम्स",
  category: "news",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  creator: "शाह टाइम्स",
  publisher: "शाह टाइम्स",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "hi_IN",
    siteName: "शाह टाइम्स",
    title: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
    description: "पश्चिमी उत्तर प्रदेश की हिंदी समाचार आवाज़।",
    images: [{ url: "/images/shah-times-logo.webp", alt: "शाह टाइम्स" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "शाह टाइम्स",
    description: "सच छुपाता नहीं, छापता है।",
    images: ["/images/shah-times-logo.webp"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#790e16",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="hi" data-scroll-behavior="smooth">
      <body>
        <Script
          id="google-adsense"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5194769743711179"
          strategy="beforeInteractive"
          async={true}
          crossOrigin="anonymous"
        />

        <GoogleAnalytics />

        {children}
      </body>
    </html>
  );
}