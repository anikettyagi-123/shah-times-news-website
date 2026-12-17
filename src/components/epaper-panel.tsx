"use client";

import {
  CalendarDays, FileText, ArrowUpRight, Newspaper,
} from "lucide-react";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SafeImage } from "@/components/safe-image";
import { EpaperPdfCanvas } from "@/components/epaper-pdf-canvas";

export function EpaperPanel({ bundle }: { bundle: PublicEpaperBundle }) {
  const paper = bundle.latest;

  return (
    <section className="rail-card epaper-card" id="epaper">
      <div className="rail-heading">
        <Newspaper size={20} />
        <h2>ई-पेपर</h2>
      </div>

      <div className="epaper-body">
        <a
          className={`paper-preview${paper ? " paper-preview-clickable" : ""}`}
          href={paper ? "/epaper" : undefined}
          aria-label={paper ? `${paper.title} पढ़ें` : "ई-पेपर"}
        >
          {paper ? (
            paper.coverUrl ? (
              <SafeImage src={paper.coverUrl} alt={`${paper.title} का पहला पृष्ठ`} />
            ) : (
              <EpaperPdfCanvas
                url={paper.pdfUrl}
                pageNumber={1}
                className="epaper-home-pdf-cover"
                label="नवीनतम ई-पेपर का पहला पृष्ठ"
              />
            )
          ) : (
            <div className="paper-placeholder">
              <b>शाह टाइम्स</b>
              <span>दैनिक समाचार पत्र</span>
              <i /><i /><i />
              <div><i /><i /><i /></div>
              <i /><i />
              <small>सच छुपाता नहीं, छापता है</small>
            </div>
          )}
          {paper && <span className="paper-preview-open">पढ़ें</span>}
        </a>

        <div className="epaper-info">
          {paper ? (
            <>
              <small><CalendarDays size={13} /> नवीनतम उपलब्ध अंक · {paper.dateLabel}</small>
              <strong>{paper.title}</strong>
              <span className="epaper-home-copy">पूरा अखबार पढ़ें और पुराने अंकों के लिए तारीख़ चुनें।</span>
              <a className="paper-read-button" href="/epaper">
                <FileText size={15} /> ई-पेपर पढ़ें <ArrowUpRight size={13} />
              </a>
            </>
          ) : (
            <>
              <small><CalendarDays size={13} /> नया अंक</small>
              <strong>अभी कोई प्रकाशित ई-पेपर उपलब्ध नहीं है।</strong>
              <span className="epaper-empty-note">नया अंक प्रकाशित होने पर यहां दिखाई देगा।</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
