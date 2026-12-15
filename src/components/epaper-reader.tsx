 "use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, X, ZoomIn, Newspaper } from "lucide-react";
import Link from "next/link";
import type { PublicClipping, PublicEpaperBundle } from "@/lib/epaper-public";

export default function EpaperReader({
  bundle,
  initialPageNumber = 1,
  initialClipId = "",
}: {
  bundle: PublicEpaperBundle;
  initialPageNumber?: number;
  initialClipId?: string;
}) {
  const firstPageIndex = bundle.pages.findIndex((page) => page.pageNumber === initialPageNumber);
  const [pageIndex, setPageIndex] = useState(firstPageIndex >= 0 ? firstPageIndex : 0);
  const [selected, setSelected] = useState<PublicClipping | null>(
    initialClipId ? bundle.clippings.find((clip) => clip.id === initialClipId) ?? null : null
  );
  const page = bundle.pages[pageIndex];
  const pageClips = useMemo(() => page?.clippings ?? [], [page]);
  const move = (delta: number) => setPageIndex((current) => Math.max(0, Math.min(bundle.pages.length - 1, current + delta)));

  return (
    <main className="epaper-reader-page">
      <div className="epaper-reader-top">
        <Link href="/" className="reader-back"><ArrowLeft size={16}/> मुख्य पृष्ठ</Link>
        <div><Newspaper size={20}/><strong>{bundle.latest?.title ?? "शाह टाइम्स ई-पेपर"}</strong></div>
        <span>{page ? `पृष्ठ ${page.pageNumber}` : bundle.latest?.dateLabel ?? "ई-पेपर"}</span>
      </div>

      {bundle.pages.length ? (
        <>
          <div className="reader-issue-links">
            {bundle.currentDayIssues.map((issue) => (
              <Link key={issue.id} href={`/epaper?id=${issue.id}`} className={issue.id === bundle.latest?.id ? "active" : ""}>{issue.title}</Link>
            ))}
            {bundle.archive.slice(0, 8).map((issue) => (
              <Link key={issue.id} href={`/epaper?id=${issue.id}`}>{issue.dateLabel}</Link>
            ))}
          </div>
          <div className="reader-toolbar">
            <button onClick={() => move(-1)} disabled={pageIndex === 0}><ArrowLeft size={16}/> पिछला पृष्ठ</button>
            <span>{pageIndex + 1} / {bundle.pages.length}</span>
            <button onClick={() => move(1)} disabled={pageIndex >= bundle.pages.length - 1}>अगला पृष्ठ <ArrowRight size={16}/></button>
          </div>
          <div className="reader-layout">
            <section className="reader-paper-wrap">
              <div className="reader-paper">
                <img src={page?.imageUrl} alt={`शाह टाइम्स पृष्ठ ${page?.pageNumber ?? ""}`} />
                {pageClips.filter((clip) => clip.width > 0 && clip.height > 0).map((clip) => (
                  <button
                    key={clip.id}
                    className="reader-hotspot"
                    style={{ left: `${clip.x * 100}%`, top: `${clip.y * 100}%`, width: `${clip.width * 100}%`, height: `${clip.height * 100}%` }}
                    onClick={() => setSelected(clip)}
                    aria-label={`${clip.title} पढ़ें`}
                    title={clip.title}
                  ><span>{clip.title}</span></button>
                ))}
              </div>
              <p className="reader-hint">अखबार में हाइलाइट किए गए समाचार पर क्लिक करके पूरी कटिंग पढ़ें।</p>
            </section>
            <aside className="reader-clips">
              <h2>इस पृष्ठ की खबरें</h2>
              {pageClips.length ? pageClips.map((clip) => (
                <button key={clip.id} onClick={() => setSelected(clip)} className="reader-clip-item">
                  <img src={clip.imageUrl} alt=""/><span>{clip.title}</span><ZoomIn size={15}/>
                </button>
              )) : <p>इस पृष्ठ के लिए कोई कटिंग उपलब्ध नहीं है।</p>}
            </aside>
          </div>
        </>
      ) : (
        <div className="reader-state">
          <b>इस ई-पेपर के पृष्ठ पूर्वावलोकन अभी उपलब्ध नहीं हैं।</b>
          <p>CMS में E-paper के Do Clipping सेक्शन से पृष्ठ पर clipping बनाकर Save Page &amp; Clippings करें।</p>
          {bundle.latest?.pdfUrl && <a href={bundle.latest.pdfUrl} target="_blank" rel="noreferrer">पूरा PDF खोलें</a>}
        </div>
      )}

      {bundle.latest?.pdfUrl && (
        <div className="reader-pdf-action"><a href={bundle.latest.pdfUrl} target="_blank" rel="noreferrer">पूरा अखबार PDF में पढ़ें <ArrowRight size={14}/></a></div>
      )}

      {selected && (
        <div className="clip-modal" role="dialog" aria-modal="true" onClick={() => setSelected(null)}>
          <div className="clip-modal-card" onClick={(event) => event.stopPropagation()}>
            <div><strong>{selected.title}</strong><button onClick={() => setSelected(null)} aria-label="बंद करें"><X size={20}/></button></div>
            <img src={selected.imageUrl} alt={selected.title}/>
          </div>
        </div>
      )}
    </main>
  );
}
