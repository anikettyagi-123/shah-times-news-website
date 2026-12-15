import Link from "next/link";
import { Scissors, ArrowUpRight } from "lucide-react";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SafeImage } from "@/components/safe-image";
import { SectionHeading } from "@/components/news-card";

export function ClippingsStrip({ bundle }: { bundle: PublicEpaperBundle }) {
  const items = bundle.clippings;
  const selectedEditionId = bundle.latest?.id;
  return (
    <section className="clippings-section">
      <SectionHeading eyebrow="FROM THE PRINT EDITION" title="अखबार की खास कटिंग" href="/epaper" linkLabel="ई-पेपर देखें" />
      {items.length > 0 ? (
        <div className="clippings-grid">
          {items.slice(0, 6).map((item) => (
            <Link className="clipping-card" key={item.id} href={`/epaper?id=${selectedEditionId}&page=${item.pageNumber}&clip=${encodeURIComponent(item.id)}`}>
              <SafeImage src={item.imageUrl} alt={item.title} />
              <span>{item.title}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="clippings-empty">
          <Scissors size={23} />
          <div><b>कटिंग जल्द यहां दिखाई देंगी</b><span>CMS में प्रकाशित ई-पेपर के पहले पृष्ठ और सुरक्षित कटिंग यहां अपने आप दिखाई देंगी।</span></div>
          <Link href="/epaper">ई-पेपर देखें <ArrowUpRight size={14} /></Link>
        </div>
      )}
    </section>
  );
}
