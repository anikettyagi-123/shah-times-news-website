import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock3, MapPin, Share2, Eye } from "lucide-react";
import { getPublicSiteData, getNewsBySlug, formatHindiDate } from "@/lib/public-content";
import { renderableNewsHtml, richInlineHtml, richTextFallback } from "@/lib/public-rich-content";
import { SiteFooter, SiteHeader, LiveTicker } from "@/components/site-chrome";
import { NewsCard, SectionHeading } from "@/components/news-card";
import { SafeImage } from "@/components/safe-image";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const dynamic = "force-dynamic";
export const revalidate = 0;

async function loadSiteData() {
  try {
    return await getPublicSiteData();
  } catch (error) {
    console.error("Article Firebase data unavailable. Check Firebase configuration and public read rules.", error);
    return { news: [], categories: [], liveNews: [], videos: [], shorts: [], specialCoverage: [], tags: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadSiteData();
  const story = getNewsBySlug(data.news, slug);
  if (!story) return { title: "खबर नहीं मिली | शाह टाइम्स", robots: { index: false, follow: false } };

  const title = story.seo.title || story.title;
  const description = story.seo.metaDescription || story.summary;
  const image = story.seo.ogImage || story.imageUrl || "/images/shah-times-logo.webp";
  return {
    title,
    description,
    keywords: [...story.tags, story.category, "हिंदी समाचार", "शाह टाइम्स"],
    alternates: { canonical: `/news/${story.slug}` },
    openGraph: {
      title: story.seo.ogTitle || title,
      description: story.seo.ogDescription || description,
      type: "article",
      locale: "hi_IN",
      publishedTime: story.publishedAt,
      modifiedTime: story.updatedAt,
      images: [{ url: image, alt: story.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await loadSiteData();
  const story = getNewsBySlug(data.news, slug);
  if (!story) notFound();

  const related = data.news
    .filter((item) => item.id !== story.id && (
      (story.categoryId && item.categoryId === story.categoryId) ||
      item.category.toLocaleLowerCase("hi-IN") === story.category.toLocaleLowerCase("hi-IN")
    ))
    .slice(0, 4);
  const contentHtml = renderableNewsHtml(story.contentHtml || richTextFallback(story.content));
  const titleHtml = richInlineHtml(story.titleHtml, story.title);
  const summaryHtml = richInlineHtml(story.summaryHtml, story.summary);
  const storyUrl = `${SITE_URL}/news/${story.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: story.title,
    description: story.summary,
    image: story.imageUrl ? [story.imageUrl] : [`${SITE_URL}/images/shah-times-logo.webp`],
    datePublished: story.publishedAt,
    dateModified: story.updatedAt || story.publishedAt,
    author: { "@type": "Person", name: story.reporterName || "शाह टाइम्स" },
    publisher: {
      "@type": "Organization",
      name: "शाह टाइम्स",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/images/shah-times-logo.webp` },
    },
    mainEntityOfPage: storyUrl,
  };

  const tickerItems = data.liveNews.length
    ? data.liveNews.map((item) => ({ id: item.id, text: item.text }))
    : data.news.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  return (
    <main className="shah-site">
      <SiteHeader categories={data.categories} />
      <LiveTicker items={tickerItems} />
      <div className="site-container article-page">
        <div className="article-breadcrumb">
          <Link href="/">होम</Link><span>›</span>
          <Link href={`/category/${story.categorySlug}`}>{story.category}</Link><span>›</span>
          <span>खबर</span>
        </div>

        <article className="article-main">
          <div className="article-kicker">{story.category} <span>•</span> शाह टाइम्स</div>
          <div className="article-reporter-top">
            <span>रिपोर्ट: <b>{story.reporterName || "शाह टाइम्स रिपोर्टर"}</b></span>
            {story.location && <span><MapPin size={13} /> {story.location}</span>}
          </div>
          <h1 className="article-title-rich" dangerouslySetInnerHTML={{ __html: titleHtml }} />
          <div className="article-summary article-summary-rich" dangerouslySetInnerHTML={{ __html: summaryHtml }} />
          <div className="article-meta">
            <span><CalendarDays size={15} /> {formatHindiDate(story.publishedAt)}</span><i />
            <span><Clock3 size={15} /> {story.readTime}</span><i />
            <span><Eye size={15} /> {story.viewCount.toLocaleString("en-IN")} views</span>
          </div>
          {story.imageUrl && (
            <figure className="article-cover">
              <SafeImage src={story.imageUrl} alt={story.title} priority />
              <figcaption>शाह टाइम्स</figcaption>
            </figure>
          )}
          <div className="article-content-wrap">
            <div className="article-byline">
              <span>रिपोर्ट: <b>{story.reporterName || "शाह टाइम्स रिपोर्टर"}</b></span>
              <span>श्रेणी: <b>{story.category}</b></span>
            </div>
            <div className="article-body" dangerouslySetInnerHTML={{ __html: contentHtml }} />
            {story.tags.length > 0 && (
              <div className="article-tags">{story.tags.map((tag) => <span key={tag}>#{tag.replaceAll(" ", "")}</span>)}</div>
            )}
            <div className="article-share-row">
              <span><Share2 size={15} /> खबर साझा करें</span>
              <a href={`https://wa.me/?text=${encodeURIComponent(`${story.title} ${storyUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp पर साझा करें</a>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(storyUrl)}`} target="_blank" rel="noreferrer">Facebook</a>
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="related-section">
            <SectionHeading eyebrow="KEEP READING • SHAH TIMES" title="यह भी पढ़ें" href={`/category/${story.categorySlug}`} linkLabel="श्रेणी की खबरें देखें" />
            <div className="news-grid related-news-grid">{related.map((item, index) => <NewsCard key={item.id} story={item} number={index + 1} />)}</div>
          </section>
        )}
        <div className="article-back"><Link href="/"><ArrowLeft size={16} /> होम पेज पर वापस जाएं</Link></div>
      </div>
      <SiteFooter categories={data.categories} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </main>
  );
}
