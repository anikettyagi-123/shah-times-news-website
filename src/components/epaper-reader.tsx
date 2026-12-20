"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, CalendarDays, FileText, Newspaper, X,
  Layers3,
} from "lucide-react";
import Link from "next/link";
import type { PublicClipping, PublicEpaper, PublicEpaperBundle, PublicEpaperPage } from "@/lib/epaper-public";
import { SafeImage } from "@/components/safe-image";
import { EpaperPdfCanvas } from "@/components/epaper-pdf-canvas";
import { loadPublicEpaperPdf } from "@/lib/epaper-pdf-client";
import { ShareLinks } from "@/components/share-links";

function IssueCard({ issue }: { issue: PublicEpaper }) {
  const clippingMode = issue.mode === "clipping";
  return (
    <Link
      href={`/epaper?id=${encodeURIComponent(issue.id)}`}
      className="reader-issue-card"
      aria-label={`${issue.title}, ${clippingMode ? "पृष्ठवार ई-पेपर खोलें" : "PDF खोलें"}`}
    >
      <div className="reader-issue-cover">
        <SafeImage
          src="/shah-times-newspaper-preview.webp"
          alt="शाह टाइम्स ई-पेपर का नमूना कवर"
        />
        <span className={`reader-issue-mode ${clippingMode ? "is-clipping" : ""}`}>
          {clippingMode ? <Layers3 size={12} /> : <FileText size={12} />}
          {clippingMode ? "पृष्ठवार अंक" : "PDF अंक"}
        </span>
      </div>
      <div className="reader-issue-copy">
        <small><CalendarDays size={12} /> {issue.dateLabel}</small>
        <strong>{issue.title}</strong>
        <span>{clippingMode ? "पृष्ठ और खबर की कटिंग देखें" : "पूरा अखबार PDF में पढ़ें"}</span>
        <b>अंक खोलें <ArrowUpRight size={14} /></b>
      </div>
    </Link>
  );
}

type MobilePdfInfo = {
  pageCount: number;
  pageAspectRatio: number;
};

/**
 * Renders one PDF page only when it approaches the mobile viewport. The page
 * wrapper reserves the correct page shape so the document remains vertically
 * scrollable without loading every canvas into memory at once.
 */
function LazyMobilePdfPage({
  url,
  pageNumber,
  pageAspectRatio,
  zoom,
}: {
  url: string;
  pageNumber: number;
  pageAspectRatio: number;
  zoom: number;
}) {
  const pageRef = useRef<HTMLElement | null>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const element = pageRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: "1200px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={pageRef}
      id={`epaper-pdf-page-${pageNumber}`}
      className="reader-paper-page reader-pdf-mobile-page"
      aria-label={`PDF अखबार का पृष्ठ ${pageNumber}`}
    >
      <div className="reader-paper-page-heading">
        <strong>पृष्ठ {pageNumber}</strong>
        <span>पूरा PDF अखबार</span>
      </div>
      <div className="reader-pdf-mobile-page-scroll">
        <div
          className="reader-paper-canvas reader-pdf-mobile-page-content"
          style={{
            width: `${zoom * 100}%`,
            maxWidth: "none",
            aspectRatio: String(pageAspectRatio),
            margin: 0,
          }}
        >
          {shouldRender ? (
            <EpaperPdfCanvas
              url={url}
              pageNumber={pageNumber}
              className="reader-page-pdf-canvas"
              label="शाह टाइम्स PDF पृष्ठ"
              highQuality
              renderScaleKey={zoom}
            />
          ) : (
            <div
              role="status"
              aria-label={`पृष्ठ ${pageNumber} स्क्रॉल करने पर लोड होगा`}
              className="reader-pdf-mobile-page-placeholder"
            >
              पृष्ठ {pageNumber} स्क्रॉल करने पर लोड होगा…
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Full, vertically scrollable, centred and zoomable PDF document for mobile devices. */
function MobilePdfDocument({
  url,
  title,
  initialPageNumber = 1,
}: {
  url: string;
  title: string;
  initialPageNumber?: number;
}) {
  const [info, setInfo] = useState<MobilePdfInfo | null>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const initialScrollApplied = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setInfo(null);
    setError(false);
    setZoom(1);
    initialScrollApplied.current = false;

    loadPublicEpaperPdf(url)
      .then(async (pdf) => {
        const firstPage = await pdf.getPage(1);
        const viewport = firstPage.getViewport({ scale: 1 });
        if (cancelled) return;

        setInfo({
          pageCount: pdf.numPages,
          pageAspectRatio: viewport.width / viewport.height,
        });
      })
      .catch((loadError) => {
        if (cancelled) return;
        console.error("The complete mobile e-paper PDF could not be loaded.", loadError);
        setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    if (!info || initialScrollApplied.current || initialPageNumber <= 1) return;

    const page = Math.min(Math.max(1, Math.floor(initialPageNumber)), info.pageCount);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`epaper-pdf-page-${page}`)?.scrollIntoView({
        behavior: "instant",
        block: "start",
      });
      initialScrollApplied.current = true;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [info, initialPageNumber]);

  if (error) {
    return (
      <div className="reader-state">
        <b>पूरा PDF अभी लोड नहीं हो पाया।</b>
        <p>कृपया इंटरनेट कनेक्शन जाँचकर दोबारा प्रयास करें।</p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          मूल PDF खोलें <ArrowUpRight size={14} />
        </a>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="reader-state" role="status" aria-live="polite">
        पूरा ई-पेपर लोड हो रहा है…
      </div>
    );
  }

  const decreaseZoom = () => setZoom((current) => Math.max(1, Number((current - 0.25).toFixed(2))));
  const increaseZoom = () => setZoom((current) => Math.min(2.5, Number((current + 0.25).toFixed(2))));

  return (
    <div className="reader-pdf-mobile-viewer" aria-label={`${title}, ${info.pageCount} पृष्ठ`}>
      <div className="reader-pdf-mobile-toolbar" aria-label="PDF ज़ूम नियंत्रण">
        <span className="reader-pdf-mobile-toolbar-label">पढ़ने के लिए ज़ूम करें</span>
        <div className="reader-pdf-mobile-zoom-controls">
          <button type="button" onClick={decreaseZoom} disabled={zoom <= 1} aria-label="ज़ूम कम करें">
            −
          </button>
          <output aria-live="polite">{Math.round(zoom * 100)}%</output>
          <button type="button" onClick={increaseZoom} disabled={zoom >= 2.5} aria-label="ज़ूम बढ़ाएँ">
            +
          </button>
          <button type="button" onClick={() => setZoom(1)} disabled={zoom === 1}>
            फिट करें
          </button>
        </div>
      </div>
      <div className="reader-pdf-mobile-summary">
        {info.pageCount} पृष्ठ · पृष्ठों के बीच नीचे स्क्रॉल करें · ज़ूम करने पर क्षैतिज स्क्रॉल करें
      </div>
      <div className="reader-pdf-mobile-pages">
        {Array.from({ length: info.pageCount }, (_, index) => (
          <LazyMobilePdfPage
            key={`${url}-${index + 1}`}
            url={url}
            pageNumber={index + 1}
            pageAspectRatio={info.pageAspectRatio}
            zoom={zoom}
          />
        ))}
      </div>
    </div>
  );
}

function hasUsableClipBounds(clip: PublicClipping): boolean {
  return (
    clip.x >= 0 && clip.y >= 0 &&
    clip.width > 0 && clip.height > 0 &&
    clip.x + clip.width <= 1.01 &&
    clip.y + clip.height <= 1.01
  );
}

function PageWithClipHotspots({
  page,
  pdfUrl,
  onSelect,
}: {
  page: PublicEpaperPage;
  pdfUrl: string;
  onSelect: (clip: PublicClipping) => void;
}) {
  const positioned = page.clippings.filter(hasUsableClipBounds);

  return (
    <section className="reader-paper-page" aria-label={`अखबार का पृष्ठ ${page.pageNumber}`}>
      <div className="reader-paper-page-heading">
        <strong>पृष्ठ {page.pageNumber}</strong>
        <span>{page.clippings.length} खास खबरें</span>
      </div>

      <div className="reader-paper-canvas">
        {page.imageUrl ? (
          <SafeImage
            src={page.imageUrl}
            alt={`शाह टाइम्स ई-पेपर का पृष्ठ ${page.pageNumber}`}
            className="reader-paper-full-page-image"
          />
        ) : (
          <EpaperPdfCanvas
            url={pdfUrl}
            pageNumber={page.pageNumber}
            className="reader-page-pdf-canvas"
            label="शाह टाइम्स ई-पेपर पृष्ठ"
          />
        )}

        {positioned.map((clip) => (
          <button
            type="button"
            key={`${clip.pageId}-${clip.id}`}
            className="reader-paper-clip-hotspot"
            style={{
              left: `${clip.x * 100}%`,
              top: `${clip.y * 100}%`,
              width: `${clip.width * 100}%`,
              height: `${clip.height * 100}%`,
            }}
            title={`${clip.title} खोलें`}
            aria-label={`${clip.title} खोलें`}
            onClick={() => onSelect(clip)}
          >
            <span className="sr-only">{clip.title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function EpaperReader({
  bundle,
  initialEditionId = "",
  initialPageNumber = 1,
  initialClipId = "",
}: {
  bundle: PublicEpaperBundle;
  initialEditionId?: string;
  initialPageNumber?: number;
  initialClipId?: string;
}) {
  const paper = bundle.latest;
  const [isMobile, setIsMobile] = useState(false);
  const [selected, setSelected] = useState<PublicClipping | null>(
    initialClipId
      ? bundle.clippings.find((clip) => clip.id === initialClipId && clip.pageNumber === initialPageNumber)
        ?? bundle.clippings.find((clip) => clip.id === initialClipId)
        ?? null
      : null,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const pageNumber = Number.isFinite(initialPageNumber) && initialPageNumber > 0
    ? Math.floor(initialPageNumber)
    : 1;
  const showingEdition = Boolean(initialEditionId && paper?.id === initialEditionId);
  // Every page document belonging to a clipping-mode edition is meaningful.
  // If it has no uploaded preview image, PageWithClipHotspots renders that page
  // from the source PDF so saved clipping coordinates remain visible.
  const pagesWithContent = useMemo(() => bundle.pages, [bundle.pages]);

  function chooseDate(dateKey: string) {
    window.location.assign(`/epaper?date=${encodeURIComponent(dateKey)}`);
  }

  return (
    <main className="epaper-reader-page">
      <div className="epaper-reader-top">
        <Link href="/" className="reader-back"><ArrowLeft size={16} /> मुख्य पृष्ठ</Link>
        <div><Newspaper size={20} /><strong>शाह टाइम्स ई-पेपर संग्रह</strong></div>
        <span>{showingEdition && paper ? paper.dateLabel : paper?.dateLabel ?? "ई-पेपर"}</span>
      </div>

      {paper ? (
        <>
          {!showingEdition && (
            <>
              <div className="reader-date-toolbar">
                <label htmlFor="epaper-date"><CalendarDays size={16} /> तारीख़ चुनें</label>
                <select
                  id="epaper-date"
                  value={paper.dateKey}
                  onChange={(event) => chooseDate(event.target.value)}
                >
                  {bundle.availableDates.map((group) => (
                    <option value={group.dateKey} key={group.dateKey}>{group.dateLabel}</option>
                  ))}
                </select>
                <span>तारीख़ के अनुसार प्रकाशित सभी अंक नीचे देखें।</span>
              </div>

              <section className="reader-issues-section">
                <div className="reader-issues-heading">
                  <div>
                    <small>शाह टाइम्स • ई-पेपर संग्रह</small>
                    <h1>{paper.dateLabel} के सभी प्रकाशित अंक</h1>
                  </div>
                  <span>{bundle.currentDayIssues.length} अंक</span>
                </div>
                {bundle.currentDayIssues.length > 0 ? (
                  <div className="reader-issue-grid">
                    {bundle.currentDayIssues.map((issue) => <IssueCard key={issue.id} issue={issue} />)}
                  </div>
                ) : (
                  <div className="reader-state">इस तारीख़ के लिए कोई प्रकाशित अंक उपलब्ध नहीं है।</div>
                )}
              </section>
            </>
          )}

          {showingEdition && (
            <section className="reader-selected-edition">
              <div className="reader-selected-heading">
                <div>
                  <small>{paper.dateLabel} · {paper.mode === "clipping" ? "पृष्ठवार ई-पेपर" : "PDF संस्करण"}</small>
                  <h2>{paper.title}</h2>
                </div>
                <Link href={`/epaper?date=${encodeURIComponent(paper.dateKey)}`} className="reader-back-to-issues">
                  <ArrowLeft size={14} /> दूसरे अंक देखें
                </Link>
              </div>

              {paper.mode === "clipping" ? (
                <section className="reader-page-mode">
                  <div className="reader-mode-heading">
                    <Layers3 size={18} />
                    <div>
                      <strong>पूरा अखबार · पृष्ठवार</strong>
                      <span>अखबार के पृष्ठ पर दिखाई देने वाली कटिंग चुनकर पूरी खबर खोलें।</span>
                    </div>
                  </div>
                  {pagesWithContent.length > 0 ? (
                    <div className="reader-paper-pages">
                      {pagesWithContent.map((page) => (
                        <PageWithClipHotspots
                          key={page.id}
                          page={page}
                          pdfUrl={paper.pdfUrl}
                          onSelect={setSelected}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="reader-state">
                      <b>इस अंक के पृष्ठ अभी उपलब्ध नहीं हैं।</b>
                      <p>कृपया CMS में पृष्ठ और उनकी कटिंग प्रकाशित होने की पुष्टि करें।</p>
                      <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer">मूल PDF खोलें <ArrowUpRight size={14} /></a>
                    </div>
                  )}
                </section>
              ) : (
                <section className="reader-pdf-section">
                  <div className="reader-section-heading">
                    <div><FileText size={18} /><strong>{paper.dateLabel} का पूरा PDF अखबार</strong></div>
                  </div>
                  <div
                    className="reader-pdf-frame reader-pdf-frame-full"
                    style={isMobile ? {
                      height: "auto",
                      minHeight: 0,
                      maxHeight: "none",
                      overflow: "visible",
                      background: "transparent",
                    } : undefined}
                  >
                    {isMobile ? (
                      <MobilePdfDocument
                        url={paper.pdfUrl}
                        title={paper.title}
                        initialPageNumber={pageNumber}
                      />
                    ) : (
                      <iframe
                        src={`${paper.pdfUrl}#toolbar=1&navpanes=0&view=FitH&page=${pageNumber}`}
                        title={`${paper.title} PDF`}
                        loading="eager"
                        allow="fullscreen"
                      />
                    )}
                  </div>
                </section>
              )}

              <div className="reader-share-block">
                <strong>इस ई-पेपर को साझा करें</strong>
                <ShareLinks
                  path={`/epaper?id=${encodeURIComponent(paper.id)}`}
                  title={`${paper.title} · ${paper.dateLabel}`}
                  label="ई-पेपर साझा करें"
                />
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="reader-state">
          <b>अभी कोई प्रकाशित ई-पेपर उपलब्ध नहीं है।</b>
          <p>नया अंक प्रकाशित होने पर यहां दिखाई देगा।</p>
          <Link href="/">मुख्य पृष्ठ पर लौटें</Link>
        </div>
      )}

      {selected && showingEdition && paper?.mode === "clipping" && (
        <div className="clip-modal" role="dialog" aria-modal="true" aria-label={selected.title} onClick={() => setSelected(null)}>
          <div className="clip-modal-card" onClick={(event) => event.stopPropagation()}>
            <div>
              <strong>{selected.title}</strong>
              <button type="button" onClick={() => setSelected(null)} aria-label="बंद करें"><X size={20} /></button>
            </div>
            <img src={selected.imageUrl} alt={selected.title} />
            <p>शाह टाइम्स ई-पेपर · {paper.dateLabel} · पृष्ठ {selected.pageNumber}</p>
            <button type="button" className="clip-modal-close" onClick={() => setSelected(null)}>अखबार पर वापस जाएं</button>
          </div>
        </div>
      )}
    </main>
  );
}
