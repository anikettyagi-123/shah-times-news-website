import { Play } from "lucide-react";
import type { PublicMediaItem } from "@/lib/public-content";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SectionHeading } from "@/components/news-card";
import { SafeImage } from "@/components/safe-image";
import { ClippingsStrip } from "@/components/clippings-strip";

function TopicMediaCard({ item, short = false }: { item: PublicMediaItem; short?: boolean }) {
  const url = item.youtubeUrl || (item.youtubeVideoId
    ? `https://www.youtube.com/${short ? "shorts" : "watch?v="}${item.youtubeVideoId}`
    : "https://www.youtube.com/@shahtimesnews");

  return (
    <a className={`media-video-card ${short ? "media-short-card" : ""}`} href={url} target="_blank" rel="noopener noreferrer">
      <SafeImage src={item.thumbnailUrl || "/images/video-thumb.webp"} alt={item.title} />
      <span><Play size={22} fill="currentColor" /></span>
      <b>{item.title}</b>
      {short && <em>शॉर्ट्स</em>}
    </a>
  );
}

export function TopicMediaSections({
  videos,
  shorts,
  epaperBundle,
}: {
  videos: PublicMediaItem[];
  shorts: PublicMediaItem[];
  epaperBundle: PublicEpaperBundle;
}) {
  return (
    <div className="topic-media-sections">
      <section className="topic-media-section">
        <SectionHeading eyebrow="शाह टाइम्स टीवी" title="वीडियो रिपोर्ट" href="https://www.youtube.com/@shahtimesnews" linkLabel="सभी वीडियो देखें" />
        {videos.length ? (
          <div className="media-video-grid">
            {videos.slice(0, 6).map((item) => <TopicMediaCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="homepage-empty-state media-empty-state"><Play size={22} /><b>वीडियो रिपोर्ट जल्द यहां दिखाई देंगी।</b></div>
        )}
      </section>

      <section className="topic-media-section">
        <SectionHeading eyebrow="त्वरित अपडेट" title="वीडियो शॉर्ट्स" href="https://www.youtube.com/@shahtimesnews/shorts" linkLabel="सभी शॉर्ट्स देखें" />
        {shorts.length ? (
          <div className="shorts-grid">
            {shorts.slice(0, 6).map((item) => <TopicMediaCard key={item.id} item={item} short />)}
          </div>
        ) : (
          <div className="homepage-empty-state media-empty-state"><Play size={22} /><b>वीडियो शॉर्ट्स जल्द यहां दिखाई देंगे।</b></div>
        )}
      </section>

      <ClippingsStrip bundle={epaperBundle} />
    </div>
  );
}
///jjjj