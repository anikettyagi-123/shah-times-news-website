import Link from "next/link";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SafeImage } from "@/components/safe-image";
import { SectionHeading } from "@/components/news-card";

export function ClippingsStrip({ bundle }: { bundle: PublicEpaperBundle }) {
  const groups = (bundle.homeClippingGroups ?? [])
    .map((group) => ({
      edition: group.edition,
      clippings: group.clippings
        .filter((item) => item.pageNumber === 1 && item.imageUrl)
        .slice(0, 6),
    }))
    .filter((group) => group.clippings.length > 0)
    .slice(0, 2);

  if (!groups.length) return null;

  return (
    <section className="clippings-section" id="epaper-clippings">
      <SectionHeading
        eyebrow="प्रिंट संस्करण से"
        title="अखबार के पहले पृष्ठ की खास कटिंग"
        href="/epaper"
        linkLabel="सभी ई-पेपर देखें"
      />
      <div className="clipping-edition-groups">
        {groups.map(({ edition, clippings }, groupIndex) => (
          <section className="clipping-edition-group" key={edition.id}>
            <div className="clipping-edition-heading">
              <span className="clipping-edition-number">0{groupIndex + 1}</span>
              <div>
                <strong>{edition.title}</strong>
                <small>{edition.dateLabel} · पहले पृष्ठ की {clippings.length} कटिंग</small>
              </div>
              <Link href={`/epaper?id=${encodeURIComponent(edition.id)}`}>
                पूरा अंक देखें <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <div className="clippings-grid" aria-label={`${edition.title} की पहली पृष्ठ की कटिंग`}>
              {clippings.map((item) => (
                <Link
                  className="clipping-card"
                  key={`${edition.id}-${item.id}`}
                  href={`/epaper?id=${encodeURIComponent(edition.id)}&page=1&clip=${encodeURIComponent(item.id)}`}
                  aria-label={`${edition.title}: ${item.title}`}
                >
                  <div className="clipping-card-image">
                    <SafeImage src={item.imageUrl} alt={item.title} />
                  </div>
                  <span>{item.title}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
