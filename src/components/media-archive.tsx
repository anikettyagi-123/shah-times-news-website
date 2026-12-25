import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import type { PublicMediaItem } from "@/lib/public-content";

export function MediaArchive({
  items,
  title,
  eyebrow,
  kind,
}: {
  items: PublicMediaItem[];
  title: string;
  eyebrow: string;
  kind: "video" | "short";
}) {
  return (
    <section className="media-archive-page">
      <div className="media-archive-heading">
        <div>
          <small>{eyebrow}</small>
          <h1>{title}</h1>
        </div>
        <Link href="/"><ArrowLeft size={15} /> मुख्य पृष्ठ</Link>
      </div>
      {items.length ? (
        <div className="media-archive-grid">
          {items.map((item) => {
            const savedUrl = item.youtubeUrl || "";
            const url = kind === "short" && item.youtubeVideoId && /youtube\.com\/watch\?v=/i.test(savedUrl)
              ? `https://www.youtube.com/shorts/${item.youtubeVideoId}`
              : savedUrl || (item.youtubeVideoId
                ? `https://www.youtube.com/${kind === "short" ? "shorts" : "watch?v="}${item.youtubeVideoId}`
                : "https://www.youtube.com/@shahtimesnews");
            return (
              <a
                className={`media-video-card ${kind === "short" ? "media-short-card" : ""}`}
                key={item.id}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SafeImage src={item.thumbnailUrl || "/images/video-thumb.webp"} alt={item.title} />
                <span><Play size={24} fill="currentColor" /></span>
                <b>{item.title}</b>
                {kind === "short" && <em>शॉर्ट्स</em>}
              </a>
            );
          })}
        </div>
      ) : (
        <div className="homepage-empty-state media-empty-state">
          <Play size={24} />
          <b>इस समय कोई प्रकाशित सामग्री उपलब्ध नहीं है।</b>
        </div>
      )}
    </section>
  );
}
//mmmmm