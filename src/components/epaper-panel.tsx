"use client";

import { useState } from "react";
import {
  CalendarDays, FileText, ArrowUpRight, Newspaper, ChevronDown, ChevronUp
} from "lucide-react";
import type { PublicEpaperBundle } from "@/lib/epaper-public";
import { SafeImage } from "@/components/safe-image";

export function EpaperPanel({ bundle }: { bundle: PublicEpaperBundle }) {
  const [showArchive, setShowArchive] = useState(false);
  const paper = bundle.latest;
  const currentIssues = bundle.currentDayIssues;

  return (
    <section className="rail-card epaper-card" id="epaper">
      <div className="rail-heading">
        <Newspaper size={20} />
        <h2>आज का ई-पेपर</h2>
      </div>

      <div className="epaper-body">
        <div className="paper-preview">
          {paper?.coverUrl ? (
            <SafeImage src={paper.coverUrl} alt={`${paper.title} का पहला पृष्ठ`} />
          ) : paper?.pdfUrl ? (
            <div className="paper-placeholder">
              <b>शाह टाइम्स</b><span>दैनिक समाचार पत्र</span><i /><i /><i /><div><i /><i /><i /></div><i /><i /><small>सच छुपाता नहीं, छापता है</small>
            </div>
          ) : (
            <div className="paper-placeholder"><b>शाह टाइम्स</b><span>दैनिक समाचार पत्र</span><i /><i /><i /><div><i /><i /><i /></div><i /><i /><small>सच छुपाता नहीं, छापता है</small></div>
          )}
        </div>

        <div className="epaper-info">
          {paper ? (
            <>
              <small><CalendarDays size={13} /> दिनांक: {paper.dateLabel}</small>
              <strong>{paper.title}</strong>
              {paper.pdfUrl ? (
                <a className="paper-read-button" href={`/epaper?id=${paper.id}`}>
                  <FileText size={15} /> ई-पेपर पढ़ें <ArrowUpRight size={13} />
                </a>
              ) : <small>PDF लिंक उपलब्ध नहीं है</small>}
            </>
          ) : (
            <>
              <small><CalendarDays size={13} /> नया अंक</small>
              <strong>अभी कोई प्रकाशित ई-पेपर उपलब्ध नहीं है।</strong>
              <span className="epaper-empty-note">नया अंक प्रकाशित होने पर यहां दिखेगा।</span>
            </>
          )}
        </div>
      </div>

      {currentIssues.length > 1 && (
        <div className="epaper-same-day-list">
          <b>{paper?.dateLabel} के सभी अंक</b>
          {currentIssues.map((item) => (
            <a href={`/epaper?id=${item.id}`} key={item.id}>
              <span>{item.title}</span><ArrowUpRight size={13} />
            </a>
          ))}
        </div>
      )}

      {bundle.archive.length > 0 && (
        <button className="old-issues" onClick={() => setShowArchive((value) => !value)} aria-expanded={showArchive}>
          {showArchive ? "पुराने अंक छिपाएं" : `पुराने अंक देखें (${bundle.archive.length})`}
          {showArchive ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      )}

      {showArchive && bundle.archive.length > 0 && (
        <div className="paper-archive">
          {bundle.archive.map((item) => (
            <a key={item.id} href={`/epaper?id=${item.id}`}>
              <span>{item.dateLabel} · {item.title}</span><ArrowUpRight size={12} />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
