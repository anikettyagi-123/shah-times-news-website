"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  Clock3, Flame, Map, Landmark, ShieldAlert, GraduationCap, HeartPulse,
  Wheat, BriefcaseBusiness, Trophy, Clapperboard, Cpu, FileText, MapPin,
  Play, ArrowUpRight, ChevronRight, Star, Newspaper
} from "lucide-react";
import type {
  PublicCategory, PublicNewsItem, PublicLiveNews, PublicMediaItem,
  PublicSpecialCoverage,
} from "@/lib/public-content";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SiteHeader, LiveTicker, SiteFooter } from "@/components/site-chrome";
import { EpaperPanel } from "@/components/epaper-panel";
import { ClippingsStrip } from "@/components/clippings-strip";
import { LatestNewsList, MiniNewsRow, NewsCard, SectionHeading } from "@/components/news-card";
import { SafeImage } from "@/components/safe-image";
import { richInlineHtml } from "@/lib/public-rich-content";

const categoryIcons: Record<string, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  map: Map, india: Landmark, politics: Landmark, crime: ShieldAlert, education: GraduationCap,
  health: HeartPulse, agriculture: Wheat, business: BriefcaseBusiness,
  sports: Trophy, culture: Landmark, entertainment: Clapperboard,
  technology: Cpu, editorial: FileText
};

type HomepageProps = {
  news: PublicNewsItem[];
  categories: PublicCategory[];
  liveNews: PublicLiveNews[];
  videos: PublicMediaItem[];
  shorts: PublicMediaItem[];
  specialCoverage: PublicSpecialCoverage[];
  tags: string[];
  epaperBundle: PublicEpaperBundle;
};

function HeroCarousel({ slides }: { slides: PublicNewsItem[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 5200);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (!slides.length) {
    return (
      <section className="hero-carousel hero-empty" aria-label="मुख्य खबरें">
        <div className="hero-empty-copy"><Newspaper size={34} /><small>SHAH TIMES • NEWS DESK</small><h1>आपकी विश्वसनीय खबरों का मंच</h1><p>प्रकाशित खबरें CMS से जुड़ते ही यहां दिखाई देंगी।</p></div>
      </section>
    );
  }

  const safeActive = active % slides.length;
  const story = slides[safeActive] ?? slides[0];
  return (
    <section className="hero-carousel" aria-label="ब्रेकिंग और मुख्य खबरें">
      <Link href={`/news/${story.slug}`} className="hero-image-link" key={story.id}>
        <SafeImage src={story.imageUrl || "/images/news-fallback.webp"} alt={story.title} className="hero-image" priority />
        <span className="hero-category">{story.category}</span>
        <span className="hero-photo-note">शाह टाइम्स</span>
        <div className="hero-shade" />
        <div className="hero-copy">
          <small><Flame size={14} fill="currentColor" /> {story.tags.some((tag) => /breaking|ब्रेकिंग|बड़ी खबर/i.test(tag)) ? "ब्रेकिंग न्यूज़" : "आज की बड़ी खबर"}</small>
          <div className="hero-title-rich" role="heading" aria-level={1} dangerouslySetInnerHTML={{ __html: richInlineHtml(story.titleHtml, story.title) }} />
          <div className="hero-summary-rich" dangerouslySetInnerHTML={{ __html: richInlineHtml(story.summaryHtml, story.summary) }} />
          <div className="hero-meta"><span><Clock3 size={12} /> {story.readTime}</span><i /><span><MapPin size={12} /> {story.location || story.reporterName}</span></div>
        </div>
      </Link>
      {slides.length > 1 && (
        <div className="hero-indicators" aria-label="मुख्य खबर स्लाइड">
          {slides.map((slide, index) => (
            <button key={slide.id} onClick={() => setActive(index)} className={safeActive === index ? "active" : ""} aria-label={`मुख्य खबर ${index + 1}`}>
              <span />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function CategoryTiles({ categories }: { categories: PublicCategory[] }) {
  const visible = categories.slice(0, 8);
  if (!visible.length) return null;
  return (
    <div className="category-tiles" aria-label="समाचार श्रेणियां">
      {visible.map((category) => {
        const Icon = categoryIcons[category.slug] ?? categoryIcons.map ?? FileText;
        return (
          <Link href={`/category/${category.slug}`} key={category.id} className="category-tile">
            <Icon size={26} strokeWidth={2.1} />
            <b>{category.name}</b>
            <small>की खबरें</small>
          </Link>
        );
      })}
    </div>
  );
}

function CategoryPanel({ category, stories }: { category: PublicCategory; stories: PublicNewsItem[] }) {
  if (!stories.length) return null;
  const lead = stories[0];
  const Icon = categoryIcons[category.slug] ?? FileText;
  return (
    <section className="category-panel">
      <div className="category-panel-heading">
        <h2><span className="category-panel-icon"><Icon size={18} strokeWidth={2.4} /></span>{category.name}</h2>
        <Link href={`/category/${category.slug}`}>सभी देखें <ChevronRight size={15} /></Link>
      </div>
      <div className="category-panel-content">
        <article className="category-feature">
          <Link href={`/news/${lead.slug}`} className="category-feature-image">
            <SafeImage src={lead.imageUrl || "/images/news-fallback.webp"} alt={lead.title} />
          </Link>
          <small>{lead.category} <span>•</span> {lead.readTime}</small>
          <h3><Link href={`/news/${lead.slug}`} dangerouslySetInnerHTML={{ __html: richInlineHtml(lead.titleHtml, lead.title) }} /></h3>
        </article>
        <div className="category-mini-list">
          {stories.slice(1, 6).map((story) => <MiniNewsRow key={story.id} story={story} />)}
        </div>
      </div>
    </section>
  );
}

function MediaCard({ item, short = false }: { item: PublicMediaItem; short?: boolean }) {
  const url = item.youtubeUrl || (item.youtubeVideoId ? `https://www.youtube.com/watch?v=${item.youtubeVideoId}` : "https://www.youtube.com/@shahtimesnews");
  return (
    <a className={`media-video-card ${short ? "media-short-card" : ""}`} href={url} target="_blank" rel="noreferrer">
      <SafeImage src={item.thumbnailUrl || "/images/video-thumb.webp"} alt={item.title} />
      <span><Play size={24} fill="currentColor" /></span>
      <b>{item.title}</b>
      {short && <em>SHORTS</em>}
    </a>
  );
}

function VideoRail({ videos }: { videos: PublicMediaItem[] }) {
  const firstVideo = videos[0];
  return (
    <section className="rail-card video-rail" id="videos">
      <div className="rail-heading"><Play size={18} fill="currentColor" /><h2>शाह टाइम्स TV</h2></div>
      {firstVideo ? (
        <a className="video-cover" href={firstVideo.youtubeUrl} target="_blank" rel="noreferrer">
          <SafeImage src={firstVideo.thumbnailUrl || "/images/video-thumb.webp"} alt={firstVideo.title} />
          <span className="play-button"><Play size={23} fill="currentColor" /></span>
          <b>{firstVideo.title}</b>
        </a>
      ) : (
        <div className="media-rail-empty"><Play size={23} /><span>नई वीडियो रिपोर्ट जल्द यहां दिखाई देंगी।</span></div>
      )}
      <a className="channel-link" href="https://www.youtube.com/@shahtimesnews" target="_blank" rel="noreferrer">YouTube चैनल देखें <ArrowUpRight size={13} /></a>
    </section>
  );
}

function LocalNewsPanel({ categorySlug }: { categorySlug: string }) {
  return (
    <section className="local-panel">
      <div className="local-panel-heading">
        <div><small>GROUND REPORT • WESTERN UTTAR PRADESH</small><h2>आपका शहर, आपकी खबर</h2></div>
        <MapPin size={31} />
      </div>
      <div className="district-grid">
        {["मुजफ्फरनगर", "शामली", "सहारनपुर", "मेरठ", "बागपत", "गाजियाबाद", "नोएडा", "लखनऊ"].map((district, index) => (
          <Link href={`/category/${categorySlug}`} key={district}><small>{String(index + 1).padStart(2, "0")}</small>{district}<ArrowUpRight size={13} /></Link>
        ))}
      </div>
    </section>
  );
}

function SpecialCoverageSection({ items }: { items: PublicSpecialCoverage[] }) {
  if (!items.length) return null;
  return (
    <section className="special-coverage-section">
      <SectionHeading eyebrow="SHAH TIMES • IN-DEPTH" title="विशेष कवरेज" href="/#special-coverage" linkLabel="सभी विशेष कवरेज" />
      <div className="special-coverage-grid">
        {items.slice(0, 4).map((coverage) => (
          <Link href={`/special-coverage/${coverage.id}`} className="special-coverage-card" key={coverage.id}>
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
    </section>
  );
}

export default function Homepage({
  news,
  categories,
  liveNews,
  videos,
  shorts,
  specialCoverage,
  tags,
  epaperBundle,
}: HomepageProps) {
  const latest = useMemo(() => [...news].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)), [news]);
  const breaking = useMemo(() => {
    const marked = latest.filter((story) =>
      story.tags.some((tag) => /breaking|ब्रेकिंग|बड़ी खबर/i.test(tag))
    );
    return (marked.length ? marked : latest).slice(0, 5);
  }, [latest]);

  const tickerItems = liveNews.length
    ? liveNews.map((item) => ({ id: item.id, text: item.text }))
    : latest.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));
  const categoryGroups = categories
    .map((category) => ({ category, stories: latest.filter((story) =>
      (story.categoryId && story.categoryId === category.id) ||
      story.category.toLocaleLowerCase("hi-IN") === category.name.toLocaleLowerCase("hi-IN")
    ) }))
    .filter((item) => item.stories.length > 0);
  const primaryCategorySlug = categories[0]?.slug ?? "uttar-pradesh";

  return (
    <main className="shah-site">
      <SiteHeader categories={categories} />
      <LiveTicker items={tickerItems} />

      <div className="site-container page-content">
        <div className="lead-layout">
          <div className="hero-stack">
            <HeroCarousel slides={breaking} />
            <Link href={categories[0] ? `/category/${categories[0].slug}` : "#latest"} className="homepage-promo">
              <span className="promo-kicker">SHAH TIMES • जनहित की आवाज़</span>
              <strong>आपके शहर की हर अहम खबर, सबसे पहले</strong>
              <span>मुज़फ्फरनगर से पश्चिमी उत्तर प्रदेश तक — पढ़ें जमीनी रिपोर्ट और विश्वसनीय खबरें <b>अभी पढ़ें ↗</b></span>
              <i>शाह टाइम्स</i>
            </Link>
          </div>
          <LatestNewsList stories={latest.slice(0, 5)} />
          <aside className="right-rail">
            <EpaperPanel bundle={epaperBundle} />
            <VideoRail videos={videos} />
          </aside>
        </div>

        <CategoryTiles categories={categories} />

        <section className="news-section main-headlines" id="latest">
          <SectionHeading eyebrow="SHAH TIMES • TOP STORIES" title="मुख्य खबरें" href={categories[0] ? `/category/${categories[0].slug}` : "#latest"} linkLabel="सभी मुख्य खबरें देखें" />
          {latest.length ? (
            <div className="news-grid main-news-grid">
              {latest.slice(0, 4).map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
            </div>
          ) : (
            <div className="homepage-empty-state"><Newspaper size={27} /><b>अभी कोई खबर प्रकाशित नहीं हुई है।</b><span>CMS में प्रकाशित की गई खबरें यहां अपने आप दिखाई देंगी।</span></div>
          )}
        </section>

        <SpecialCoverageSection items={specialCoverage} />
        <LocalNewsPanel categorySlug={primaryCategorySlug} />

        {categoryGroups.length > 0 && (
          <section className="category-mosaic" aria-label="श्रेणीवार खबरें">
            {categoryGroups.map(({ category, stories }) => (
              <CategoryPanel key={category.id} category={category} stories={stories} />
            ))}
          </section>
        )}

        <ClippingsStrip bundle={epaperBundle} />

        <section className="media-section" id="videos">
          <div className="media-video-panel">
            <SectionHeading eyebrow="WATCH • UNDERSTAND • KNOW" title="वीडियो रिपोर्ट" href="https://www.youtube.com/@shahtimesnews" linkLabel="YouTube चैनल देखें" />
            {videos.length ? (
              <div className="media-video-grid">
                {videos.slice(0, 6).map((item) => <MediaCard key={item.id} item={item} />)}
              </div>
            ) : (
              <div className="homepage-empty-state media-empty-state"><Play size={25} /><b>वीडियो रिपोर्ट जल्द यहां दिखाई देंगी।</b></div>
            )}
          </div>
          <aside className="editorial-card">
            <small>BEYOND THE HEADLINES</small>
            <h2>खबर से आगे,<br /><em>सच की गहराई तक।</em></h2>
            <p>जमीनी रिपोर्ट, जनहित के मुद्दे और आपके शहर की आवाज़।</p>
            <Link href={categories.find((item) => /संपादकीय|editorial/i.test(item.name)) ? `/category/${categories.find((item) => /संपादकीय|editorial/i.test(item.name))!.slug}` : "#latest"}>संपादकीय पढ़ें <ArrowUpRight size={15} /></Link>
            <span className="editorial-watermark">शाह टाइम्स</span>
          </aside>
        </section>

        <section className="shorts-section" id="shorts">
          <SectionHeading eyebrow="QUICK UPDATES • YOUTUBE SHORTS" title="YouTube Shorts" href="https://www.youtube.com/@shahtimesnews/shorts" linkLabel="सभी Shorts देखें" />
          {shorts.length ? (
            <div className="shorts-grid">
              {shorts.slice(0, 8).map((item) => <MediaCard key={item.id} item={item} short />)}
            </div>
          ) : (
            <div className="homepage-empty-state media-empty-state"><Play size={25} /><b>नए YouTube Shorts जल्द यहां दिखाई देंगे।</b></div>
          )}
        </section>

        {tags.length > 0 && (
          <div className="trending-strip">
            <b>✦ लोकप्रिय विषय</b>
            {tags.map((tag) => <Link href={`/search?q=${encodeURIComponent(tag)}`} key={tag}>#{tag.replaceAll(" ", "")}</Link>)}
          </div>
        )}
      </div>
      <SiteFooter categories={categories} />
    </main>
  );
}
