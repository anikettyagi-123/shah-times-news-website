"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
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


const DIPR_LANDING_URL = "https://www.facebook.com/UttarakhandDIPR";

function DiprAdBanner({
  src,
  alt,
  showLabel = true,
}: {
  src: string;
  alt: string;
  showLabel?: boolean;
}) {
  return (
    <section className="dipr-ad" aria-label="Government advertisement">
      <a
        href={DIPR_LANDING_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="dipr-ad-link"
      >
        <SafeImage src={src} alt={alt} className="dipr-ad-image" />
      </a>
      {showLabel && <span className="dipr-ad-label">विज्ञापन</span>}
    </section>
  );
}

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
      <span className="media-video-thumb">
        <SafeImage src={item.thumbnailUrl || "/images/video-thumb.webp"} alt={item.title} />
        <span className="media-video-play"><Play size={24} fill="currentColor" /></span>
        {short && <em>शॉर्ट्स</em>}
      </span>
      <b>{item.title}</b>
    </a>
  );
}

function DiprVideoCard({
  src,
  poster,
  title,
}: {
  src: string;
  poster: string;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);

  const startPlayback = () => {
    const player = videoRef.current;
    if (!player) return;

    setPlaybackError(false);
    const playRequest = player.play();
    if (playRequest && typeof playRequest.catch === "function") {
      playRequest.catch(() => setPlaybackError(true));
    }
  };

  return (
    <article className="dipr-video-card">
      <div className="dipr-video-frame">
        <video
          ref={videoRef}
          className="dipr-video-player"
          src={src}
          controls
          playsInline
          preload="metadata"
          poster={poster}
          onLoadedMetadata={() => setPlaybackError(false)}
          onCanPlay={() => setPlaybackError(false)}
          onError={() => setPlaybackError(true)}
          onPlaying={() => {
            setHasStarted(true);
            setPlaybackError(false);
          }}
          aria-label={title}
        >
          आपका ब्राउज़र वीडियो चलाने का समर्थन नहीं करता।
        </video>
        {!hasStarted && !playbackError && (
          <button
            className="dipr-video-click-to-play"
            type="button"
            onClick={startPlayback}
            aria-label={`${title} चलाएं`}
          >
            <Play size={26} fill="currentColor" />
          </button>
        )}
      </div>
      <h3>{title}</h3>
      {playbackError && (
        <p className="dipr-video-error" role="status">
          वीडियो वेबसाइट पर नहीं चल पाया।{" "}
          <a href={src} target="_blank" rel="noopener noreferrer">वीडियो सीधे खोलें</a>
        </p>
      )}
    </article>
  );
}

function ShahTimesNewsPanel({
  stories,
  title,
  variant = "lead",
}: {
  stories: PublicNewsItem[];
  title: string;
  variant?: "lead" | "middle";
}) {
  const visibleStories = stories.slice(0, variant === "middle" ? 4 : 3);

  return (
    <aside className={`shah-news-brief shah-news-brief-${variant}`} aria-label={title}>
      <div className="shah-news-brief-heading">
        <span><Newspaper size={15} /> शाह टाइम्स • न्यूज़ डेस्क</span>
        <h3>{title}</h3>
      </div>
      {visibleStories.length ? (
        <div className="shah-news-brief-list">
          {visibleStories.map((story, index) => (
            <Link href={`/news/${encodeURIComponent(story.slug)}`} className="shah-news-brief-item" key={story.id}>
              <span className="shah-news-brief-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="shah-news-brief-copy">
                <small>{story.category}</small>
                <b dangerouslySetInnerHTML={{ __html: richInlineHtml(story.titleHtml, story.title) }} />
              </span>
              <ArrowUpRight size={14} />
            </Link>
          ))}
        </div>
      ) : (
        <p className="shah-news-brief-empty">ताज़ा और महत्वपूर्ण खबरें पढ़ने के लिए शाह टाइम्स के साथ बने रहें।</p>
      )}
      {variant === "middle" && (
        <div className="shah-news-brief-motto">
          <span>SHAH TIMES</span>
          <b>हर खबर पर नज़र, हर पल आपके साथ।</b>
          <small>देश • राजनीति • समाज • कारोबार</small>
        </div>
      )}
      <Link className="shah-news-brief-footer" href="/latest">
        सभी खबरें पढ़ें <ArrowUpRight size={14} />
      </Link>
    </aside>
  );
}

function DiprMiddleCampaignSection() {
  return (
    <section className="dipr-middle-campaign" aria-label="उत्तराखंड सरकार का विज्ञापन और वीडियो">
      <div className="dipr-middle-campaign-ad">
        <DiprAdBanner
          src="/images/ads/300x600%20(Middle).jpeg"
          alt="Uttarakhand Government advertisement"
        />
      </div>
      <div className="dipr-middle-video">
        <DiprVideoCard
          src="https://shahtimesnews.com/media/dipr/uttarakhand-campaign-2-web.mp4"
          poster="/images/dipr/uttarakhand-campaign-2-poster.webp"
          title="स्वरोजगार एवं उद्यमिता योजना"
        />
      </div>
    </section>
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
          <span className="video-cover-thumb">
            <SafeImage src={firstVideo.thumbnailUrl || "/images/video-thumb.webp"} alt={firstVideo.title} />
            <span className="play-button"><Play size={23} fill="currentColor" /></span>
          </span>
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

      <div className="site-container dipr-top-ad-container">
        <DiprAdBanner
          src="/images/ads/728x90%20(Top).jpeg"
          alt="Uttarakhand Government advertisement"
          showLabel={false}
        />
      </div>

      <div className="site-container page-content">
        <div className="lead-layout">
          <div className="lead-main-column">
            <div className="lead-editorial-column">
              <HeroCarousel slides={carouselSlides} />
              <div className="lead-main-video">
                <DiprVideoCard
                  src="https://shahtimesnews.com/media/dipr/uttarakhand-campaign-1.mp4"
                  poster="/images/dipr/uttarakhand-campaign-1-poster.webp"
                  title="निवेश से निश्चितता: उत्तराखंड"
                />
              </div>
            </div>
            <div className="lead-latest-column">
              <LatestNewsList stories={latest.slice(0, 4)} />
              <ShahTimesNewsPanel
                stories={latest.slice(4, 7).length ? latest.slice(4, 7) : latest.slice(0, 3)}
                title="आज की बड़ी खबरें"
                variant="lead"
              />
              <div className="shah-lead-brand-card" aria-label="शाह टाइम्स परिचय">
                <div className="shah-lead-brand-card-kicker">SHAH TIMES <span>•</span> भरोसेमंद पत्रकारिता</div>
                <strong>हर खबर पर नज़र, हर पल आपके साथ।</strong>
                <small>देश <i>•</i> राजनीति <i>•</i> समाज <i>•</i> कारोबार</small>
                <span className="shah-lead-brand-card-mark" aria-hidden="true">ST</span>
              </div>
            </div>
          </div>
          <aside className="right-rail">
            <div className="dipr-ad-top-rectangle-slot">
              <DiprAdBanner
                src="/images/ads/300x250%20(Top).jpeg"
                alt="Uttarakhand Government advertisement"
              />
            </div>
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

        <div className="dipr-ad-middle-wide-slot">
          <DiprAdBanner
            src="/images/ads/970x250%20(Middle).jpeg"
            alt="Uttarakhand Government advertisement"
          />
        </div>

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

        <DiprMiddleCampaignSection />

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
      <style jsx global>{`
        /* Two aligned columns: campaign video under the hero; news brief under latest news. */
        .shah-site .lead-layout {
          display: grid;
          grid-template-columns: minmax(0, 3.1fr) minmax(280px, 1fr);
          align-items: start;
          gap: 14px;
        }
        .shah-site .lead-main-column {
          min-width: 0;
          display: grid;
          grid-template-columns: minmax(0, 2.05fr) minmax(250px, 1.04fr);
          align-items: start;
          gap: 14px;
        }
        .shah-site .lead-editorial-column,
        .shah-site .lead-latest-column {
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 14px;
        }
        .shah-site .lead-latest-column > * {
          width: 100%;
          min-width: 0;
          max-width: none;
        }
        .shah-site .lead-main-video {
          min-width: 0;
          width: 100%;
          max-width: none;
          justify-self: stretch;
          margin: 0;
        }
        .shah-site .lead-main-video .dipr-video-card {
          width: 100%;
          max-width: none;
          margin: 0;
        }
        .shah-site .lead-latest-column .shah-news-brief {
          height: auto;
          min-height: 0;
          flex: 0 0 auto;
        }
        .shah-site .shah-lead-brand-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 7px;
          min-height: 116px;
          width: 100%;
          padding: 17px 20px;
          border: 1px solid #d5ad70;
          border-radius: 11px;
          color: #fff4dc;
          background:
            radial-gradient(ellipse at 94% 8%, #c45d54 0%, transparent 36%),
            linear-gradient(118deg, #65111b 0%, #911d28 58%, #5b0e18 100%);
          box-shadow: 0 5px 16px #5b11151c, inset 0 0 0 1px #f1d39b30;
        }
        .shah-site .shah-lead-brand-card::before {
          content: "";
          position: absolute;
          z-index: -1;
          width: 150px;
          height: 150px;
          right: -44px;
          top: -72px;
          border: 1px solid #edc98545;
          border-radius: 50%;
          box-shadow: 0 0 0 12px #edc9850c, 0 0 0 26px #edc9850a;
        }
        .shah-site .shah-lead-brand-card-kicker {
          color: #e7c58c;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .12em;
        }
        .shah-site .shah-lead-brand-card-kicker span { padding: 0 4px; color: #fff0cb; }
        .shah-site .shah-lead-brand-card strong {
          max-width: 92%;
          color: #fff9ec;
          font-family: inherit;
          font-size: clamp(15px, 1.15vw, 19px);
          line-height: 1.35;
          font-weight: 800;
        }
        .shah-site .shah-lead-brand-card small {
          color: #f1d7ad;
          font-size: 11px;
          font-weight: 600;
        }
        .shah-site .shah-lead-brand-card small i { padding: 0 2px; color: #e7bb72; font-style: normal; }
        .shah-site .shah-lead-brand-card-mark {
          position: absolute;
          right: 18px;
          bottom: 10px;
          color: #f3d7a1;
          opacity: .18;
          font: 900 40px/1 Georgia, serif;
          letter-spacing: -.12em;
        }

        /* Middle campaign: one slightly wider vertical banner + one horizontal video. */
        .shah-site .dipr-middle-campaign {
          display: grid;
          grid-template-columns: 300px minmax(0, 1fr);
          gap: 16px;
          align-items: stretch;
          margin: 22px 0 26px;
        }
        .shah-site .dipr-middle-campaign-ad {
          position: relative;
          width: 300px;
          height: 600px;
          max-width: 100%;
          justify-self: center;
          align-self: start;
        }
        .shah-site .dipr-middle-campaign-ad .dipr-ad {
          position: relative;
          width: 100%;
          height: 600px;
        }
        .shah-site .dipr-middle-campaign-ad .dipr-ad-label {
          position: absolute;
          right: 0;
          bottom: -18px;
        }
        .shah-site .dipr-middle-campaign-ad .dipr-ad,
        .shah-site .dipr-middle-campaign-ad .dipr-ad-link,
        .shah-site .dipr-middle-campaign-ad .dipr-ad-image {
          display: block;
          width: 100%;
        }
        .shah-site .dipr-middle-campaign-ad .dipr-ad-image {
          height: auto;
        }
        .shah-site .dipr-middle-video {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          box-sizing: border-box;
          min-width: 0;
          width: 100%;
          height: 600px;
          min-height: 0;
          max-height: 600px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 0;
          padding: 24px 16px 0;
          border-radius: 12px;
          background-color: #650d18;
          background-image: url("/images/dipr/Shah%20Time%20ad.webp");
          background-position: center top;
          background-size: cover;
          background-repeat: no-repeat;
          box-shadow: inset 0 0 0 1px #e6bd8b55, 0 5px 18px #3d0a101c;
        }
        /* Side ornaments are part of Shah Time ad.webp. Avoid drawing a second set of rings. */
        .shah-site .dipr-middle-video::before,
        .shah-site .dipr-middle-video::after {
          display: none;
          content: none;
        }
        .shah-site .dipr-middle-video .dipr-video-card {
          flex: 0 1 auto;
          width: min(100%, 660px);
          min-width: 0;
          max-width: 660px;
          display: grid;
          gap: 6px;
          align-content: start;
          margin: 0 auto;
        }
        .shah-site .dipr-video-card {
          width: 100%;
          min-width: 0;
          max-width: none;
          display: grid;
          gap: 7px;
          align-content: start;
          margin: 0 auto;
        }
        .shah-site .dipr-video-frame {
          position: relative;
          z-index: 1;
          width: 100%;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border: 1px solid #f2d6ae88;
          border-radius: 9px;
          background: #171313;
          box-shadow: 0 5px 16px #22070b55;
        }
        .shah-site .dipr-video-player {
          position: absolute;
          inset: 0;
          z-index: 1;
          display: block;
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: #171313;
          object-fit: contain;
        }
        .shah-site .dipr-video-click-to-play {
          position: absolute;
          z-index: 2;
          top: 50%;
          left: 50%;
          display: grid;
          width: 58px;
          height: 58px;
          place-items: center;
          transform: translate(-50%, -50%);
          border: 2px solid #fff;
          border-radius: 50%;
          color: #fff;
          background: #941b29e8;
          box-shadow: 0 3px 14px #17030655;
          cursor: pointer;
        }
        .shah-site .dipr-video-click-to-play:hover {
          background: #b42c38;
        }
        .shah-site .dipr-video-card h3 {
          margin: 0;
          color: var(--maroon, #64121a);
          font-size: 13px;
          font-weight: 800;
          line-height: 1.4;
        }
        .shah-site .dipr-video-error {
          margin: 0;
          color: #8b1720;
          font-size: 11px;
          font-weight: 700;
        }
        .shah-site .dipr-video-error a {
          color: #68141b;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        /* News desk fills the remaining space with real, current Shah Times stories. */
        .shah-site .shah-news-brief {
          min-width: 0;
          display: flex;
          flex-direction: column;
          padding: 13px 14px 11px;
          border: 1px solid #e8d8bf;
          border-top: 3px solid #8b1720;
          border-radius: 10px;
          background: linear-gradient(145deg, #fffefb 0%, #fff8ec 100%);
          box-shadow: 0 3px 12px #4b25100d;
        }
        .shah-site .shah-news-brief-heading > span {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #9a6b37;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .04em;
        }
        .shah-site .shah-news-brief-heading h3 {
          margin: 5px 0 8px;
          color: #65141c;
          font-family: inherit;
          font-size: 17px;
          line-height: 1.25;
          font-weight: 900;
        }
        .shah-site .shah-news-brief-list {
          display: grid;
          gap: 0;
        }
        .shah-site .shah-news-brief-item {
          display: grid;
          grid-template-columns: 27px minmax(0, 1fr) 14px;
          align-items: start;
          gap: 8px;
          padding: 9px 0;
          border-top: 1px solid #eadfce;
          color: inherit;
          text-decoration: none;
        }
        .shah-site .shah-news-brief-number {
          display: grid;
          width: 25px;
          height: 25px;
          place-items: center;
          border-radius: 50%;
          color: #8b1720;
          background: #f6e9d6;
          font-size: 10px;
          font-weight: 900;
        }
        .shah-site .shah-news-brief-copy {
          display: grid;
          gap: 3px;
          min-width: 0;
        }
        .shah-site .shah-news-brief-copy small {
          color: #9b6d3b;
          font-size: 10px;
          font-weight: 800;
        }
        .shah-site .shah-news-brief-copy b {
          display: -webkit-box;
          overflow: hidden;
          color: #2d2421;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.4;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }
        .shah-site .shah-news-brief-item > svg {
          margin-top: 4px;
          color: #9a6b37;
        }
        .shah-site .shah-news-brief-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-top: auto;
          padding-top: 9px;
          border-top: 1px solid #eadfce;
          color: #851923;
          font-size: 11px;
          font-weight: 900;
          text-decoration: none;
        }
        .shah-site .shah-news-brief-empty {
          color: #74645a;
          font-size: 12px;
          line-height: 1.55;
        }
        .shah-site .shah-news-brief-middle {
          min-height: 570px;
        }
        .shah-site .shah-news-brief-motto {
          display: grid;
          gap: 5px;
          margin-top: auto;
          padding: 16px 12px 13px;
          border-radius: 7px;
          background: linear-gradient(130deg, #78151e, #a2252b);
          color: #fff8e9;
        }
        .shah-site .shah-news-brief-motto span {
          color: #eacb8e;
          font-family: Georgia, serif;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: .14em;
        }
        .shah-site .shah-news-brief-motto b {
          font-size: 14px;
          line-height: 1.45;
        }
        .shah-site .shah-news-brief-motto small {
          color: #f3ddc2;
          font-size: 10px;
          font-weight: 700;
        }
        /* Homepage video cards: keep every title below its thumbnail. */
        .shah-site .media-video-card {
          position: relative;
          display: flex;
          flex-direction: column;
          height: auto;
          min-width: 0;
          max-height: none;
          aspect-ratio: auto;
          overflow: visible;
          border-radius: 0;
          background: transparent;
          text-decoration: none;
        }
        .shah-site .media-video-card::after,
        .shah-site .video-cover::after {
          display: none;
          content: none;
        }
        .shah-site .media-video-card > .media-video-thumb {
          position: relative;
          inset: auto;
          left: auto;
          top: auto;
          z-index: auto;
          transform: none;
          display: block;
          width: 100%;
          height: auto;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border: 0;
          border-radius: 8px;
          color: #fff;
          background: #171313;
          box-shadow: none;
          place-items: unset;
        }
        .shah-site .media-video-thumb > img {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .shah-site .media-video-thumb .media-video-play {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          display: grid;
          width: 44px;
          height: 44px;
          place-items: center;
          border: 2px solid #fff;
          border-radius: 50%;
          color: #fff;
          background: #8a111bdc;
          box-shadow: 0 2px 8px #0006;
        }
        .shah-site .media-video-card > b {
          position: static;
          display: block;
          margin: 7px 0 0;
          color: var(--maroon, #64121a);
          font-size: 13px;
          line-height: 1.4;
          font-weight: 800;
        }
        .shah-site .media-video-thumb em {
          position: absolute;
          z-index: 3;
          top: 8px;
          left: 8px;
          padding: 3px 7px;
          border-radius: 3px;
          color: #fff;
          background: #a41c23;
          font: 800 9px Arial, sans-serif;
          font-style: normal;
        }
        .shah-site .media-short-card > .media-video-thumb {
          aspect-ratio: 9 / 16;
          max-height: 300px;
        }
        .shah-site .media-short-card .media-video-thumb > img {
          object-fit: contain;
          background: #171313;
        }
        .shah-site .video-cover {
          position: relative;
          display: flex;
          flex-direction: column;
          height: auto;
          margin: 12px;
          overflow: visible;
          border-radius: 0;
          background: transparent;
          text-decoration: none;
        }
        .shah-site .video-cover-thumb {
          position: relative;
          display: block;
          width: 100%;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          border-radius: 8px;
          background: #171313;
        }
        .shah-site .video-cover-thumb > img {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .shah-site .video-cover .play-button {
          top: 50%;
        }
        .shah-site .video-cover > b {
          position: static;
          display: block;
          margin: 7px 0 0;
          color: var(--maroon, #64121a);
          font-size: 13px;
          line-height: 1.4;
        }
        @media (max-width: 1200px) {
          .shah-site .dipr-middle-campaign {
            grid-template-columns: 300px minmax(0, 1fr);
            align-items: stretch;
          }
          .shah-site .dipr-middle-campaign-ad {
            width: 300px;
            height: 600px;
            grid-column: 1;
          }
          .shah-site .dipr-middle-video {
            grid-column: 2;
            height: 600px;
            min-height: 0;
            max-height: 600px;
            padding: 14px 14px;
          }
        }
        @media (max-width: 1100px) {
          .shah-site .lead-layout {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        @media (max-width: 820px) {
          .shah-site .lead-main-column {
            grid-template-columns: minmax(0, 1fr);
          }
          .shah-site .lead-main-video { max-width: 100%; }
          .shah-site .dipr-middle-campaign {
            grid-template-columns: minmax(0, 1fr);
            gap: 14px;
          }
          .shah-site .dipr-middle-campaign-ad,
          .shah-site .dipr-middle-video {
            width: 100%;
            min-height: 0;
            grid-column: 1;
            grid-row: auto;
          }
          .shah-site .dipr-middle-campaign-ad {
            width: min(300px, 100%);
            height: auto;
          }
          .shah-site .dipr-middle-campaign-ad .dipr-ad { height: auto; }
          .shah-site .dipr-middle-campaign-ad .dipr-ad-image { height: auto; }
          .shah-site .dipr-middle-campaign-ad .dipr-ad-label {
            position: static;
            display: block;
          }
          .shah-site .dipr-middle-video {
            height: auto;
            max-height: none;
            min-height: 0;
            padding: 18px 14px;
            background:
              radial-gradient(ellipse at 88% 12%, #b64c50 0%, transparent 34%),
              radial-gradient(ellipse at 8% 90%, #4d1018 0%, transparent 42%),
              linear-gradient(135deg, #70131d 0%, #941f2a 52%, #5c1019 100%);
          }
          .shah-site .dipr-middle-video .dipr-video-card { max-width: 640px; }
        }
        @media (max-width: 480px) {
          .shah-site .dipr-middle-campaign {
            margin: 16px 0 20px;
          }
          .shah-site .dipr-video-card h3,
          .shah-site .media-video-card > b,
          .shah-site .video-cover > b {
            font-size: 12px;
          }
          .shah-site .shah-news-brief { padding: 11px 12px 10px; }
        }
        /* Desktop refinement: widen the campaign video without increasing the 600px card height. */
        @media (min-width: 821px) {
          .shah-site .dipr-middle-video {
            height: 600px;
            min-height: 600px;
            max-height: 600px;
            justify-content: flex-start;
            gap: 0;
            padding: 24px 16px 0;
          }
          .shah-site .dipr-middle-video .dipr-video-card {
            width: min(100%, 660px);
            max-width: 660px;
            margin: 18px auto 0;
          }
          .shah-site .dipr-middle-video .dipr-video-card h3 {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .shah-site .media-video-thumb > img { transition: none; }
        }
      `}</style>
    </main>
  );
}
