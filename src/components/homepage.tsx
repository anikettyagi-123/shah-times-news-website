"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  Map, Landmark, ShieldAlert, GraduationCap, HeartPulse,
  Wheat, BriefcaseBusiness, Trophy, Clapperboard, Cpu, FileText,
  Play, ArrowUpRight, ChevronRight, Star, Newspaper, Tag as TagIcon,
} from "lucide-react";
import type {
  PublicCategory, PublicNewsItem, PublicLiveNews, PublicMediaItem,
  PublicSpecialCoverage,
} from "@/lib/public-content";
import {
  getTagStories, isEditorialReservedTag, isMainHeadlineTag, tagHref,
} from "@/lib/public-content-shared";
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
  technology: Cpu, editorial: FileText,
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
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (!slides.length) {
    return (
      <section className="hero-feature hero-feature-empty" aria-label="मुख्य खबरें">
        <div className="hero-carousel hero-empty">
          <div className="hero-empty-copy">
            <Newspaper size={34} />
            <small>शाह टाइम्स • समाचार डेस्क</small>
            <h1>आपकी विश्वसनीय खबरों का मंच</h1>
            <p>प्रकाशित खबरें संपादकीय पैनल से प्रकाशित होते ही यहां दिखाई देंगी।</p>
          </div>
        </div>
        <Link className="hero-caption-card" href="/latest">
          <span>शाह टाइम्स</span>
          <strong>ताज़ा और भरोसेमंद खबरें पढ़ें</strong>
          <em>सभी खबरें देखें <ArrowUpRight size={15} /></em>
        </Link>
      </section>
    );
  }

  const safeActive = active % slides.length;
  const story = slides[safeActive] ?? slides[0];

  return (
    <section className="hero-feature" aria-label="मुख्य खबरों का स्लाइडर">
      <div className="hero-carousel">
        <Link href={`/news/${encodeURIComponent(story.slug)}`} className="hero-image-link" key={story.id} aria-label={story.title}>
          <SafeImage
            src={story.imageUrl || "/images/news-fallback.webp"}
            alt={story.title}
            className="hero-image"
            priority
          />
        </Link>
        {slides.length > 1 && (
          <div className="hero-indicators" aria-label="मुख्य खबर स्लाइड">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => setActive(index)}
                className={safeActive === index ? "active" : ""}
                aria-label={`मुख्य खबर ${index + 1}`}
                aria-current={safeActive === index ? "true" : undefined}
              >
                <span />
              </button>
            ))}
          </div>
        )}
      </div>

      <Link href={`/news/${encodeURIComponent(story.slug)}`} className="hero-caption-card" key={`caption-${story.id}`}>
        <span className="hero-caption-kicker">शाह टाइम्स <i /> {story.category}</span>
        <strong dangerouslySetInnerHTML={{ __html: richInlineHtml(story.titleHtml, story.title) }} />
        <em>पूरी खबर पढ़ें <ArrowUpRight size={15} /></em>
      </Link>
    </section>
  );
}

function CategoryTiles({ categories }: { categories: PublicCategory[] }) {
  const visible = categories.slice(0, 6);
  if (!visible.length) return null;
  return (
    <nav className="category-tiles" aria-label="समाचार श्रेणियां">
      {visible.map((category) => {
        const Icon = categoryIcons[category.slug] ?? FileText;
        return (
          <Link href={`/category/${encodeURIComponent(category.slug)}`} key={category.id} className="category-tile">
            <span className="category-tile-icon"><Icon size={22} strokeWidth={2} /></span>
            <b>{category.name}</b>
            <small>समाचार पढ़ें</small>
          </Link>
        );
      })}
    </nav>
  );
}


function MoreCategoryTiles({ categories }: { categories: PublicCategory[] }) {
  const remaining = categories.slice(6);
  if (!remaining.length) return null;

  return (
    <section className="more-category-section" aria-label="अन्य समाचार श्रेणियां">
      <div className="more-category-heading">
        <span>अन्य श्रेणियां</span>
        <Link href="/latest">सभी खबरें देखें <ArrowUpRight size={14} /></Link>
      </div>
      <nav className="category-tiles category-tiles-more">
        {remaining.map((category) => {
          const Icon = categoryIcons[category.slug] ?? FileText;
          return (
            <Link href={`/category/${encodeURIComponent(category.slug)}`} key={category.id} className="category-tile">
              <span className="category-tile-icon"><Icon size={20} strokeWidth={2} /></span>
              <b>{category.name}</b>
              <small>समाचार पढ़ें</small>
            </Link>
          );
        })}
      </nav>
    </section>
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
        <Link href={`/category/${encodeURIComponent(category.slug)}`}>सभी देखें <ChevronRight size={15} /></Link>
      </div>
      <div className="category-panel-content">
        <article className="category-feature">
          <Link href={`/news/${encodeURIComponent(lead.slug)}`} className="category-feature-image">
            <SafeImage src={lead.imageUrl || "/images/news-fallback.webp"} alt={lead.title} />
          </Link>
          <small>{lead.category} <span>•</span> {lead.readTime}</small>
          <h3><Link href={`/news/${encodeURIComponent(lead.slug)}`} dangerouslySetInnerHTML={{ __html: richInlineHtml(lead.titleHtml, lead.title) }} /></h3>
        </article>
        <div className="category-mini-list">
          {stories.slice(1, 5).map((story) => <MiniNewsRow key={story.id} story={story} />)}
        </div>
      </div>
    </section>
  );
}

function TagPanel({ tag, stories }: { tag: string; stories: PublicNewsItem[] }) {
  if (!stories.length) return null;
  const lead = stories[0];
  return (
    <section className="category-panel tag-panel">
      <div className="category-panel-heading">
        <h2><span className="category-panel-icon"><TagIcon size={17} /></span>{tag}</h2>
        <Link href={tagHref(tag)}>सभी देखें <ChevronRight size={15} /></Link>
      </div>
      <div className="category-panel-content">
        <article className="category-feature">
          <Link href={`/news/${encodeURIComponent(lead.slug)}`} className="category-feature-image">
            <SafeImage src={lead.imageUrl || "/images/news-fallback.webp"} alt={lead.title} />
          </Link>
          <small>{lead.category} <span>•</span> {lead.readTime}</small>
          <h3><Link href={`/news/${encodeURIComponent(lead.slug)}`} dangerouslySetInnerHTML={{ __html: richInlineHtml(lead.titleHtml, lead.title) }} /></h3>
        </article>
        <div className="category-mini-list">
          {stories.slice(1, 5).map((story) => <MiniNewsRow key={story.id} story={story} />)}
        </div>
      </div>
    </section>
  );
}

function MediaCard({ item, short = false }: { item: PublicMediaItem; short?: boolean }) {
  const url = item.youtubeUrl || (item.youtubeVideoId
    ? `https://www.youtube.com/${short ? "shorts" : "watch?v="}${item.youtubeVideoId}`
    : "https://www.youtube.com/@shahtimesnews");
  return (
    <a className={`media-video-card ${short ? "media-short-card" : ""}`} href={url} target="_blank" rel="noopener noreferrer">
      <SafeImage src={item.thumbnailUrl || "/images/video-thumb.webp"} alt={item.title} />
      <span><Play size={24} fill="currentColor" /></span>
      <b>{item.title}</b>
      {short && <em>शॉर्ट्स</em>}
    </a>
  );
}

function VideoRail({ videos }: { videos: PublicMediaItem[] }) {
  const firstVideo = videos[0];
  return (
    <section className="rail-card video-rail" id="videos">
      <div className="rail-heading">
        <Play size={18} fill="currentColor" />
        <h2>शाह टाइम्स टीवी</h2>
      </div>
      {firstVideo ? (
        <a className="video-cover" href={firstVideo.youtubeUrl} target="_blank" rel="noopener noreferrer">
          <SafeImage src={firstVideo.thumbnailUrl || "/images/video-thumb.webp"} alt={firstVideo.title} />
          <span className="play-button"><Play size={23} fill="currentColor" /></span>
          <b>{firstVideo.title}</b>
        </a>
      ) : (
        <div className="media-rail-empty">
          <Play size={23} />
          <span>नई वीडियो रिपोर्ट जल्द यहां दिखाई देंगी।</span>
        </div>
      )}
      <a className="channel-link" href="/videos">
        सभी वीडियो देखें <ArrowUpRight size={13} />
      </a>
    </section>
  );
}

function SpecialCoverageSection({ items }: { items: PublicSpecialCoverage[] }) {
  if (!items.length) return null;
  return (
    <section className="special-coverage-section" id="special-coverage">
      <SectionHeading eyebrow="शाह टाइम्स • विशेष पड़ताल" title="विशेष कवरेज" href="/special-coverage" linkLabel="सभी विशेष कवरेज" />
      <div className="special-coverage-grid">
        {items.map((coverage) => (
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
  const latest = useMemo(
    () => [...news].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    [news],
  );

  const carouselSlides = useMemo(() => {
    const selected = latest.filter((story) =>
      story.tags.some((tag) => /breaking|ब्रेकिंग|बड़ी\s*ख़?बर/i.test(tag) || isMainHeadlineTag(tag))
    );
    return (selected.length >= 2 ? selected : latest).slice(0, 5);
  }, [latest]);

  const mainNews = useMemo(
    () => latest.filter((story) => story.tags.some(isMainHeadlineTag)),
    [latest],
  );

  const tickerItems = liveNews.length
    ? liveNews.map((item) => ({
        id: item.id,
        text: item.text,
        href: `/search?q=${encodeURIComponent(item.text)}`,
      }))
    : latest.slice(0, 8).map((item) => ({ id: item.id, text: item.title, href: `/news/${item.slug}` }));

  const categoryGroups = categories
    .map((category) => ({
      category,
      stories: latest.filter((story) =>
        (story.categoryId && story.categoryId === category.id) ||
        story.category.toLocaleLowerCase("hi-IN") === category.name.toLocaleLowerCase("hi-IN")
      ),
    }))
    .filter((item) => item.stories.length > 0);

  const topicGroups = tags
    .filter((tag) => !isEditorialReservedTag(tag))
    .slice(0, 4)
    .map((tag) => ({ tag, stories: getTagStories(latest, tag) }))
    .filter((item) => item.stories.length > 0);


  return (
    <main className="shah-site">
      <SiteHeader categories={categories} tags={tags} />
      <LiveTicker items={tickerItems} />

      <div className="site-container page-content">
        <div className="lead-layout">
          <HeroCarousel slides={carouselSlides} />
          <LatestNewsList stories={latest.slice(0, 4)} />
          <aside className="right-rail">
            <EpaperPanel bundle={epaperBundle} />
            <VideoRail videos={videos} />
          </aside>
        </div>

        <CategoryTiles categories={categories} />

        <section className="news-section main-headlines" id="main-headlines">
          <SectionHeading
            eyebrow="शाह टाइम्स • मुख्य खबरें"
            title="मुख्य खबरें"
            href="/main-news"
            linkLabel="सभी मुख्य खबरें"
          />
          {mainNews.length ? (
            <div className="news-grid main-news-grid">
              {mainNews.slice(0, 4).map((story, index) => <NewsCard key={story.id} story={story} number={index + 1} />)}
            </div>
          ) : (
            <div className="homepage-empty-state main-news-empty">
              <Newspaper size={23} />
              <b>मुख्य खबरें जल्द यहां दिखाई देंगी।</b>
              <span>संपादकीय पैनल में खबर को “मुख्य खबर” टैग देने पर वह इस भाग में दिखाई देगी।</span>
            </div>
          )}
        </section>


        <SpecialCoverageSection items={specialCoverage} />

        <MoreCategoryTiles categories={categories} />

        {topicGroups.length > 0 && (
          <section className="topic-mosaic" aria-label="टैग के अनुसार खबरें">
            <SectionHeading eyebrow="शाह टाइम्स • लोकप्रिय विषय" title="विषयवार खबरें" href="/latest" linkLabel="सभी खबरें" />
            <div className="category-mosaic">
              {topicGroups.map(({ tag, stories }) => <TagPanel key={tag} tag={tag} stories={stories} />)}
            </div>
          </section>
        )}

        <section className="media-section" id="video-reports">
          <div className="media-video-panel">
            <SectionHeading eyebrow="देखें • समझें • जानें" title="वीडियो रिपोर्ट" href="/videos" linkLabel="सभी वीडियो देखें" />
            {videos.length ? (
              <div className="media-video-grid">
                {videos.slice(0, 4).map((item) => <MediaCard key={item.id} item={item} />)}
              </div>
            ) : (
              <div className="homepage-empty-state media-empty-state"><Play size={25} /><b>वीडियो रिपोर्ट जल्द यहां दिखाई देंगी।</b></div>
            )}
          </div>
        </section>

        <ClippingsStrip bundle={epaperBundle} />

        {categoryGroups.length > 0 && (
          <section className="category-section" aria-label="श्रेणीवार खबरें">
            <SectionHeading eyebrow="शाह टाइम्स • समाचार श्रेणियां" title="श्रेणीवार खबरें" href="/latest" linkLabel="सभी खबरें" />
            <div className="category-mosaic category-mosaic-only">
              {categoryGroups.map(({ category, stories }) => (
                <CategoryPanel key={category.id} category={category} stories={stories} />
              ))}
            </div>
          </section>
        )}

        <section className="shorts-section" id="shorts">
          <SectionHeading eyebrow="त्वरित अपडेट • वीडियो शॉर्ट्स" title="वीडियो शॉर्ट्स" href="/shorts" linkLabel="सभी शॉर्ट्स देखें" />
          {shorts.length ? (
            <div className="shorts-grid">
              {shorts.slice(0, 8).map((item) => <MediaCard key={item.id} item={item} short />)}
            </div>
          ) : (
            <div className="homepage-empty-state media-empty-state"><Play size={25} /><b>नए वीडियो शॉर्ट्स जल्द यहां दिखाई देंगे।</b></div>
          )}
        </section>

        {tags.filter((tag) => !isEditorialReservedTag(tag)).length > 0 && (
          <div className="trending-strip">
            <b>✦ लोकप्रिय विषय</b>
            {tags.filter((tag) => !isEditorialReservedTag(tag)).slice(0, 14).map((tag) => (
              <Link href={tagHref(tag)} key={tag}>#{tag.replaceAll(" ", "")}</Link>
            ))}
          </div>
        )}
      </div>
      <SiteFooter categories={categories} />
    </main>
  );
}
