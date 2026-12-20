import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays } from "lucide-react";
import { getPublicNewsListingData, getPublicHeaderData, getPublicMedia, getCategoryStories, normalizeRouteSlug } from "@/lib/public-content";
import { getPublicEpaperBundle } from "@/lib/epaper-public";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";
import { TopicMediaSections } from "@/components/topic-media-sections";

export const revalidate = 3600;

async function getData() {
  try {
    const [listing, videos, shorts] = await Promise.all([
      getPublicNewsListingData(),
      getPublicMedia("videos", "video"),
      getPublicMedia("shorts", "short"),
    ]);
    return { ...listing, videos, shorts };
  } catch (error) {
    console.error("Category Firebase content unavailable. Check Firebase configuration and read rules.", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], tags: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicHeaderData().catch(() => ({ categories: [], liveNews: [], tags: [] }));
  const category = data.categories.find((item) => normalizeRouteSlug(item.slug) === normalizeRouteSlug(slug) || normalizeRouteSlug(item.name) === normalizeRouteSlug(slug));
  if (!category) return { title: "श्रेणी नहीं मिली | शाह टाइम्स", robots: { index: false, follow: false } };

  return {
    title: `${category.name} की ताज़ा खबरें`,
    description: `शाह टाइम्स पर पढ़ें ${category.name} से जुड़ी ताज़ा हिंदी खबरें, महत्वपूर्ण अपडेट और विशेष रिपोर्ट।`,
    keywords: [category.name, `${category.name} समाचार`, "हिंदी न्यूज़", "शाह टाइम्स"],
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { title: `${category.name} की ताज़ा खबरें | शाह टाइम्स`, type: "website", locale: "hi_IN" },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, epaperBundle] = await Promise.all([getData(), getPublicEpaperBundle(undefined, true)]);
  const category = data.categories.find((item) => normalizeRouteSlug(item.slug) === normalizeRouteSlug(slug) || normalizeRouteSlug(item.name) === normalizeRouteSlug(slug));
  if (!category) notFound();

  const stories = getCategoryStories(data.news, category);
  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>{category.name}</span></div>
        <header className="category-page-heading">
          <small>शाह टाइम्स • श्रेणी समाचार</small>
          <h1>{category.name} की खबरें</h1>
          <p>{category.name} से जुड़ी खबरें, महत्वपूर्ण अपडेट और विशेष रिपोर्ट।</p>
          <span><CalendarDays size={14} /> नवीनतम अपडेट पहले · {stories.length} प्रकाशित खबरें</span>
        </header>
        <SectionHeading eyebrow={`शाह टाइम्स • ${category.name}`} title="ताज़ा खबरें" href="/latest" linkLabel="सभी खबरें" />
        {stories.length ? (
          <div className="news-grid category-page-grid">
            {stories.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>इस श्रेणी में अभी कोई प्रकाशित खबर उपलब्ध नहीं है।</p></div>
        )}

        <TopicMediaSections videos={data.videos} shorts={data.shorts} epaperBundle={epaperBundle} />
        <div className="category-bottom-link"><Link href="/"><ArrowRight size={16} /> होम पेज पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
