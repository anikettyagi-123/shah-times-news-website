import type { Metadata } from "next";
import Homepage from "@/components/homepage";

export const metadata: Metadata = {
  title: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
  description: "शाह टाइम्स पर पढ़ें उत्तर प्रदेश, मुजफ्फरनगर, देश, राजनीति, शिक्षा, कृषि, व्यापार, खेल और जनहित से जुड़ी हिंदी खबरें।",
  alternates: { canonical: "/" },
  openGraph: {
    title: "शाह टाइम्स | सच छुपाता नहीं, छापता है",
    description: "पश्चिमी उत्तर प्रदेश की हिंदी समाचार आवाज़।",
    type: "website",
    locale: "hi_IN",
    images: ["/images/shah-times-logo.webp"]
  }
};

export default function HomePage() {
  return <Homepage />;
}
