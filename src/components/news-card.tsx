import Link from "next/link";
import { Clock3, ArrowUpRight, MapPin } from "lucide-react";
import type { PublicNewsItem } from "@/lib/public-content";
import { formatHindiDate, isEditorialReservedTag, tagHref } from "@/lib/public-content-shared";
import { richInlineHtml } from "@/lib/public-rich-content";
import { SafeImage } from "@/components/safe-image";

function headlineHtml(story: PublicNewsItem): string {
  return richInlineHtml(story.titleHtml, story.title);
}

export function NewsCard({
  story,
  compact = false,
  number,
}: {
  story: PublicNewsItem;
  compact?: boolean;
  number?: number;
}) {
  return (
    <article className={`news-card ${compact ? "news-card-compact" : ""}`}>
      <Link href={`/news/${encodeURIComponent(story.slug)}`} className="news-card-image" aria-label={story.title}>
        <SafeImage src={story.imageUrl || "/images/news-fallback.webp"} alt={story.title} />
        {typeof number === "number" && <span className="card-number">{String(number).padStart(2, "0")}</span>}
        <span className="image-note">शाह टाइम्स</span>
      </Link>
      <div className="news-card-copy">
        <div className="card-meta-top">
          <Link href={`/category/${encodeURIComponent(story.categorySlug)}`}>{story.category}</Link>
          <span>{formatHindiDate(story.publishedAt)}</span>
        </div>
        <h3>
          <Link href={`/news/${encodeURIComponent(story.slug)}`} dangerouslySetInnerHTML={{ __html: headlineHtml(story) }} />
        </h3>
        {!compact && story.tags.some((tag) => !isEditorialReservedTag(tag)) && (
          <div className="news-card-tags">
            {story.tags.filter((tag) => !isEditorialReservedTag(tag)).slice(0, 2).map((tag) => (
              <Link href={tagHref(tag)} key={tag}>#{tag.replaceAll(" ", "")}</Link>
            ))}
          </div>
        )}
        {!compact && <div className="news-card-summary" dangerouslySetInnerHTML={{ __html: richInlineHtml(story.summaryHtml, story.summary) }} />}
        <div className="card-bottom">
          <span><Clock3 size={12} /> {story.readTime}</span>
          {story.reporterName && <span className="card-reporter">{story.reporterName}</span>}
          <Link href={`/news/${encodeURIComponent(story.slug)}`} aria-label="खबर पढ़ें"><ArrowUpRight size={15} /></Link>
        </div>
      </div>
    </article>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "सभी खबरें देखें",
}: {
  eyebrow?: string;
  title: string;
  href: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div className="section-title-wrap">
        <span className="section-mark" />
        <div><small>{eyebrow ?? "शाह टाइम्स • समाचार डेस्क"}</small><h2>{title}</h2></div>
      </div>
      <Link href={href}>{linkLabel}<ArrowUpRight size={16} /></Link>
    </div>
  );
}

export function LatestNewsList({ stories }: { stories: PublicNewsItem[] }) {
  return (
    <aside className="latest-panel">
      <div className="panel-heading"><h2><span className="flame-mark">ϟ</span> ताज़ा खबरें</h2><Link href="/latest">सभी देखें <ArrowUpRight size={14} /></Link></div>
      <div className="latest-list">
        {stories.slice(0, 5).map((story) => (
          <article className="latest-item" key={story.id}>
            <Link href={`/news/${encodeURIComponent(story.slug)}`} className="latest-thumb">
              <SafeImage src={story.imageUrl || "/images/news-fallback.webp"} alt={story.title} />
            </Link>
            <div>
              <small>{story.category}</small>
              <h3><Link href={`/news/${encodeURIComponent(story.slug)}`} dangerouslySetInnerHTML={{ __html: headlineHtml(story) }} /></h3>
              <span><MapPin size={11} /> {story.location || story.reporterName || "शाह टाइम्स"} · {story.readTime}</span>
            </div>
          </article>
        ))}
        {!stories.length && <p className="latest-empty">अभी कोई प्रकाशित खबर उपलब्ध नहीं है।</p>}
      </div>
    </aside>
  );
}

export function MiniNewsRow({ story }: { story: PublicNewsItem }) {
  return (
    <article className="mini-news-row">
      <Link href={`/news/${encodeURIComponent(story.slug)}`} className="mini-news-image">
        <SafeImage src={story.imageUrl || "/images/news-fallback.webp"} alt={story.title} />
      </Link>
      <h3><Link href={`/news/${encodeURIComponent(story.slug)}`} dangerouslySetInnerHTML={{ __html: headlineHtml(story) }} /></h3>
    </article>
  );
}
