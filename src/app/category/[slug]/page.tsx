import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays } from "lucide-react";
import { getPublicSiteData, getCategoryStories, slugifyCategory } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getData() {
  try {
    return await getPublicSiteData();
  } catch (error) {
    console.error("Category Firebase content unavailable. Check Firebase configuration and read rules.", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getData();
  const category = data.categories.find((item) => item.slug === slug || slugifyCategory(item.name) === slug);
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
  const data = await getData();
  const category = data.categories.find((item) => item.slug === slug || slugifyCategory(item.name) === slug);
  if (!category) notFound();

  const stories = getCategoryStories(data.news, category);
  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>{category.name}</span></div>
        <header className="category-page-heading">
          <small>SHAH TIMES • CATEGORY DESK</small>
          <h1>{category.name} की खबरें</h1>
          <p>{category.name} से जुड़ी खबरें, महत्वपूर्ण अपडेट और विशेष रिपोर्ट।</p>
          <span><CalendarDays size={14} /> नवीनतम अपडेट पहले · {stories.length} प्रकाशित खबरें</span>
        </header>
        <SectionHeading eyebrow={`SHAH TIMES • ${category.name}`} title="ताज़ा खबरें" href="/" linkLabel="होम पेज" />
        {stories.length ? (
          <div className="news-grid category-page-grid">
            {stories.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>इस श्रेणी में अभी कोई प्रकाशित खबर उपलब्ध नहीं है।</p></div>
        )}
        <div className="category-bottom-link"><Link href="/"><ArrowRight size={16} /> होम पेज पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
