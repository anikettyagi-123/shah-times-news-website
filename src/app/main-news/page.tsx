import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Star } from "lucide-react";
import { getPublicSiteData, isMainHeadlineTag } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "सभी मुख्य खबरें | शाह टाइम्स",
  description: "शाह टाइम्स की सभी प्रमुख हिंदी खबरें और महत्वपूर्ण अपडेट पढ़ें।",
  alternates: { canonical: "/main-news" },
};

export default async function MainNewsPage() {
  let data: Awaited<ReturnType<typeof getPublicSiteData>> = {
    news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [],
  };
  try {
    data = await getPublicSiteData();
  } catch (error) {
    console.error("Main headlines page could not load public news:", error);
  }

  const stories = data.news.filter((story) => story.tags.some(isMainHeadlineTag));
  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${encodeURIComponent(item.slug)}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page main-news-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>मुख्य खबरें</span></div>
        <header className="category-page-heading">
          <small><Star size={14} /> शाह टाइम्स • संपादकीय चयन</small>
          <h1>सभी मुख्य खबरें</h1>
          <p>महत्वपूर्ण और प्रमुख खबरों का पूरा संग्रह।</p>
          <span><CalendarDays size={14} /> {stories.length} प्रकाशित खबरें</span>
        </header>
        <SectionHeading eyebrow="संपादकीय चयन" title="मुख्य खबरों का संग्रह" href="/" linkLabel="मुख्य पृष्ठ" />
        {stories.length ? (
          <div className="news-grid category-page-grid">
            {stories.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>अभी कोई मुख्य खबर प्रकाशित नहीं है।</p></div>
        )}
        <div className="category-bottom-link"><Link href="/"><ArrowLeft size={16} /> मुख्य पृष्ठ पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
