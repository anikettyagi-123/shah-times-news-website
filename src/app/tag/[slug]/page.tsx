import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Hash } from "lucide-react";
import { getPublicNewsListingData, getPublicHeaderData, getPublicMedia, getTagStories, resolveTagName } from "@/lib/public-content";
import { getPublicEpaperBundle } from "@/lib/epaper-public";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";
import { TopicMediaSections } from "@/components/topic-media-sections";

export const revalidate = 3600;

async function loadData() {
  try {
    const [listing, videos, shorts] = await Promise.all([
      getPublicNewsListingData(),
      getPublicMedia("videos", "video"),
      getPublicMedia("shorts", "short"),
    ]);
    return { ...listing, videos, shorts };
  } catch (error) {
    console.error("Tag page could not load public content:", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], tags: [] };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicHeaderData().catch(() => ({ categories: [], liveNews: [], tags: [] }));
  const tag = resolveTagName(data.tags, slug);
  if (!tag) return { title: "विषय नहीं मिला | शाह टाइम्स", robots: { index: false, follow: false } };

  return {
    title: `#${tag} की ताज़ा खबरें | शाह टाइम्स`,
    description: `शाह टाइम्स पर ${tag} से जुड़ी सभी नवीनतम हिंदी खबरें, रिपोर्ट और वीडियो देखें।`,
    keywords: [tag, `${tag} समाचार`, "शाह टाइम्स", "हिंदी न्यूज़"],
    alternates: { canonical: `/tag/${slug}` },
    openGraph: { title: `#${tag} की खबरें | शाह टाइम्स`, type: "website", locale: "hi_IN" },
  };
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, epaperBundle] = await Promise.all([loadData(), getPublicEpaperBundle(undefined, true)]);
  const tag = resolveTagName(data.tags, slug);
  if (!tag) notFound();

  const stories = getTagStories(data.news, tag);
  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page tag-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>विषय</span><span>›</span><span>#{tag}</span></div>
        <header className="category-page-heading tag-page-heading">
          <small><Hash size={13} /> शाह टाइम्स • विषय समाचार</small>
          <h1>#{tag}</h1>
          <p>इस विषय से जुड़ी सभी प्रकाशित खबरें और रिपोर्ट।</p>
          <span><CalendarDays size={14} /> नवीनतम अपडेट पहले · {stories.length} प्रकाशित खबरें</span>
        </header>
        <SectionHeading eyebrow={`शाह टाइम्स • #${tag}`} title="इस विषय की खबरें" href="/latest" linkLabel="सभी खबरें" />
        {stories.length ? (
          <div className="news-grid category-page-grid">
            {stories.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>इस विषय पर अभी कोई प्रकाशित खबर उपलब्ध नहीं है।</p></div>
        )}
        <TopicMediaSections videos={data.videos} shorts={data.shorts} epaperBundle={epaperBundle} />
        <div className="category-bottom-link"><Link href="/"><ArrowLeft size={16} /> होम पेज पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
