import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { MediaArchive } from "@/components/media-archive";
import { getPublicHeaderData, getPublicMedia } from "@/lib/public-content";

export const revalidate = 3600;

export default async function VideosPage() {
  const [header, items] = await Promise.all([
    getPublicHeaderData().catch((error) => {
      console.error("Public site header data could not be loaded.", error);
      return { categories: [], liveNews: [], tags: [] };
    }),
    getPublicMedia("videos", "video").catch((error) => {
      console.error("Public videos could not be loaded.", error);
      return [];
    }),
  ]);
  const tickerItems = header.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }));
  return (
    <main className="shah-site">
      <SiteHeader categories={header.categories} tags={header.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container page-content">
        <MediaArchive items={items} title="वीडियो रिपोर्ट" eyebrow="शाह टाइम्स टीवी" kind="video" />
      </div>
      <SiteFooter categories={header.categories} />
    </main>
  );
}
