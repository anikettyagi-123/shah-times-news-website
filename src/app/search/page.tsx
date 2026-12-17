import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { getPublicSiteData, type PublicNewsItem } from "@/lib/public-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim().toLocaleLowerCase("hi-IN");
  let news: PublicNewsItem[] = [];
  let categories: Awaited<ReturnType<typeof getPublicSiteData>>["categories"] = [];
  let liveItems: Awaited<ReturnType<typeof getPublicSiteData>>["liveNews"] = [];
  let tags: string[] = [];

  try {
    const data = await getPublicSiteData();
    categories = data.categories;
    liveItems = data.liveNews;
    tags = data.tags;
    news = data.news.filter((story) => [
      story.title, story.summary, story.category, story.location, story.reporterName, ...story.tags,
    ].join(" ").toLocaleLowerCase("hi-IN").includes(term));
  } catch (error) {
    console.error("Search page could not load public news:", error);
  }

  const tickerItems = liveItems.length
    ? liveItems.slice(0, 8).map((item) => ({ id: item.id, text: item.text }))
    : news.slice(0, 8).map((story) => ({ id: story.id, text: story.title, href: `/news/${story.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={categories} tags={tags} />
      <LiveTicker items={tickerItems} />
      <div className="site-container category-page">
        <header className="category-page-heading">
          <small>शाह टाइम्स • समाचार खोज</small>
          <h1>खबर खोजें</h1>
          <p>{term ? `“${q}” के लिए ${news.length} परिणाम` : "शीर्षक, विषय, स्थान या टैग से खबर खोजें।"}</p>
          <form action="/search" className="public-search-form">
            <Search size={18} />
            <input name="q" defaultValue={q} placeholder="खबर खोजें..." />
            <button type="submit">खोजें</button>
          </form>
        </header>
        {news.length ? (
          <>
            <SectionHeading eyebrow="खोज परिणाम" title="मिली हुई खबरें" href="/" linkLabel="होम पेज" />
            <div className="news-grid category-page-grid">{news.map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}</div>
          </>
        ) : term ? (
          <div className="homepage-empty-state"><p>इस शब्द से कोई प्रकाशित खबर नहीं मिली।</p><Link href="/">होम पेज पर लौटें <ArrowUpRight size={14}/></Link></div>
        ) : null}
      </div>
      <SiteFooter categories={categories} />
    </main>
  );
}
