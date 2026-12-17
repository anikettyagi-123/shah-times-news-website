import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { getPublicSiteData } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";
import { SafeImage } from "@/components/safe-image";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getData() {
  try {
    return await getPublicSiteData();
  } catch (error) {
    console.error("Special coverage data unavailable:", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [] };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const data = await getData();
  const item = data.specialCoverage.find((coverage) => coverage.id === id);
  return item
    ? { title: `${item.title} | विशेष कवरेज | शाह टाइम्स`, description: item.news[0]?.summary || item.title }
    : { title: "विशेष कवरेज नहीं मिला | शाह टाइम्स", robots: { index: false, follow: false } };
}

export default async function SpecialCoveragePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getData();
  const item = data.specialCoverage.find((coverage) => coverage.id === id);
  if (!item) notFound();

  const tickerItems = data.liveNews.length
    ? data.liveNews.map((entry) => ({ id: entry.id, text: entry.text, href: `/search?q=${encodeURIComponent(entry.text)}` }))
    : data.news.slice(0, 8).map((entry) => ({ id: entry.id, text: entry.title, href: `/news/${entry.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page special-coverage-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>विशेष कवरेज</span></div>
        <header className="special-coverage-detail-header">
          <div className="special-coverage-detail-image">
            <SafeImage src={item.coverImageUrl || item.news[0]?.imageUrl || "/images/news-fallback.webp"} alt={item.title} priority />
          </div>
          <div>
            <small><Star size={14} fill="currentColor" /> शाह टाइम्स • विशेष कवरेज</small>
            <h1>{item.title}</h1>
            <p>{item.news.length} प्रकाशित खबरें इस विशेष कवरेज में शामिल हैं।</p>
          </div>
        </header>
        <SectionHeading eyebrow="विशेष कवरेज • रिपोर्ट" title="इस कवरेज की खबरें" href="/" linkLabel="होम पेज" />
        <div className="news-grid category-page-grid">
          {item.news.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
        </div>
        <div className="category-bottom-link"><Link href="/"><ArrowLeft size={16} /> होम पेज पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
