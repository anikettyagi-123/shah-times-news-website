import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { getPublicSiteData } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "सभी ताज़ा खबरें | शाह टाइम्स",
  description: "शाह टाइम्स की सभी नवीनतम हिंदी खबरें, रिपोर्ट और अपडेट पढ़ें।",
  alternates: { canonical: "/latest" },
};

export default async function LatestNewsPage() {
  let data: Awaited<ReturnType<typeof getPublicSiteData>> = {
    news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [],
  };
  try {
    data = await getPublicSiteData();
  } catch (error) {
    console.error("Latest news page could not load public news:", error);
  }

  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>सभी खबरें</span></div>
        <header className="category-page-heading">
          <small>शाह टाइम्स • समाचार डेस्क</small>
          <h1>सभी ताज़ा खबरें</h1>
          <p>नवीनतम प्रकाशित खबरें सबसे पहले पढ़ें।</p>
          <span><CalendarDays size={14} /> {data.news.length} प्रकाशित खबरें</span>
        </header>
        <SectionHeading eyebrow="सभी प्रकाशित खबरें" title="ताज़ा अपडेट" href="/" linkLabel="मुख्य पृष्ठ" />
        {data.news.length ? (
          <div className="news-grid category-page-grid">
            {data.news.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>अभी कोई प्रकाशित खबर उपलब्ध नहीं है।</p></div>
        )}
        <div className="category-bottom-link"><Link href="/"><ArrowLeft size={16} /> मुख्य पृष्ठ पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
