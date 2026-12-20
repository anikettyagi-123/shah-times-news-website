import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { MediaArchive } from "@/components/media-archive";
import { getPublicHeaderData, getPublicMedia } from "@/lib/public-content";

export const revalidate = 3600;

export default async function ShortsPage() {
  const [header, items] = await Promise.all([
    getPublicHeaderData().catch((error) => {
      console.error("Public site header data could not be loaded.", error);
      return { categories: [], liveNews: [], tags: [] };
    }),
    getPublicMedia("shorts", "short").catch((error) => {
      console.error("Public shorts could not be loaded.", error);
      return [];
    }),
  ]);
  const tickerItems = header.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }));
  return (
    <main className="shah-site">
      <SiteHeader categories={header.categories} tags={header.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container page-content">
        <MediaArchive items={items} title="वीडियो शॉर्ट्स" eyebrow="त्वरित अपडेट" kind="short" />
      </div>
      <SiteFooter categories={header.categories} />
    </main>
  );
}
