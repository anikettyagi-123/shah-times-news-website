import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { MediaArchive } from "@/components/media-archive";
import { getPublicSiteData } from "@/lib/public-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ShortsPage() {
  const data = await getPublicSiteData().catch((error) => {
    console.error("Public media data could not be loaded.", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [] };
  });
  const tickerItems = data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }));
  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container page-content">
        <MediaArchive items={data.shorts} title="वीडियो शॉर्ट्स" eyebrow="त्वरित अपडेट" kind="short" />
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
