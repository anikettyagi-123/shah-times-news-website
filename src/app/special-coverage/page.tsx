import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Star } from "lucide-react";
import { getPublicSiteData } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { SafeImage } from "@/components/safe-image";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "विशेष कवरेज | शाह टाइम्स",
  description: "शाह टाइम्स की विशेष पड़ताल, अभियान और विषयवार रिपोर्ट पढ़ें।",
  alternates: { canonical: "/special-coverage" },
};

export default async function SpecialCoverageIndexPage() {
  let data: Awaited<ReturnType<typeof getPublicSiteData>> = {
    news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [],
  };
  try {
    data = await getPublicSiteData();
  } catch (error) {
    console.error("Special coverage index could not load public content:", error);
  }

  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text, href: `/search?q=${encodeURIComponent(item.text)}` }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${encodeURIComponent(item.slug)}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} tags={data.tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page special-coverage-index">
        <div className="article-breadcrumb"><Link href="/">होम</Link><span>›</span><span>विशेष कवरेज</span></div>
        <header className="category-page-heading">
          <small><Star size={14} /> शाह टाइम्स • विशेष पड़ताल</small>
          <h1>विशेष कवरेज</h1>
          <p>महत्वपूर्ण मुद्दों और अभियानों पर शाह टाइम्स की विशेष रिपोर्ट।</p>
          <span>{data.specialCoverage.length} सक्रिय कवरेज</span>
        </header>
        {data.specialCoverage.length ? (
          <div className="special-coverage-grid special-coverage-index-grid">
            {data.specialCoverage.map((coverage) => (
              <Link href={`/special-coverage/${encodeURIComponent(coverage.id)}`} className="special-coverage-card" key={coverage.id}>
                <div className="special-coverage-image">
                  <SafeImage src={coverage.coverImageUrl || coverage.news[0]?.imageUrl || "/images/news-fallback.webp"} alt={coverage.title} />
                  <span><Star size={13} fill="currentColor" /> विशेष रिपोर्ट</span>
                </div>
                <div className="special-coverage-copy">
                  <h3>{coverage.title}</h3>
                  <p>{coverage.news.length} प्रकाशित खबरें</p>
                  <b>कवरेज पढ़ें <ArrowUpRight size={14} /></b>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="homepage-empty-state"><p>अभी कोई विशेष कवरेज प्रकाशित नहीं है।</p></div>
        )}
        <div className="category-bottom-link"><Link href="/"><ArrowLeft size={16} /> मुख्य पृष्ठ पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
    </main>
  );
}
