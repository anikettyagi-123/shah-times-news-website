import type { Metadata } from "next";
import Homepage from "@/components/homepage";
import { getPublicSiteData } from "@/lib/public-content";
import { getPublicEpaperBundle } from "@/lib/epaper-public";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
  description: "शाह टाइम्स पर पढ़ें उत्तर प्रदेश, मुजफ्फरनगर, देश, राजनीति, शिक्षा, कृषि, व्यापार, खेल और जनहित से जुड़ी ताज़ा खबरें।",
  alternates: { canonical: "/" },
  openGraph: {
    title: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
    description: "पश्चिमी उत्तर प्रदेश की हिंदी समाचार आवाज़।",
    type: "website",
    locale: "hi_IN",
    images: ["/images/shah-times-logo.webp"],
  },
};

const emptyData = {
  news: [],
  categories: [],
  liveNews: [],
  videos: [],
  shorts: [],
  specialCoverage: [],
  tags: [],
};

export default async function HomePage() {
  const [siteData, epaperBundle] = await Promise.all([
    getPublicSiteData().catch((error) => {
      console.error("Homepage Firebase content is unavailable. Check the public Firebase configuration and Firestore rules.", error);
      return emptyData;
    }),
    getPublicEpaperBundle(undefined, true),
  ]);

  return <Homepage {...siteData} epaperBundle={epaperBundle} />;
}
