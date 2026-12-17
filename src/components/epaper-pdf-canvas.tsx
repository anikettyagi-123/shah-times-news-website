"use client";

import { useEffect, useRef, useState } from "react";
import { loadPublicEpaperPdf } from "@/lib/epaper-pdf-client";

export function EpaperPdfCanvas({
  url,
  pageNumber = 1,
  className = "",
  label = "ई-पेपर पृष्ठ",
}: {
  url: string;
  pageNumber?: number;
  className?: string;
  label?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function renderPage() {
      setState("loading");
      try {
        const pdf = await loadPublicEpaperPdf(url);
        if (cancelled) return;

        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const canvas = canvasRef.current;
        const wrapper = wrapperRef.current;
        const context = canvas?.getContext("2d", { alpha: false });
        if (!canvas || !wrapper || !context) {
          throw new Error("PDF canvas is not available.");
        }

        const baseViewport = page.getViewport({ scale: 1 });
        const cssWidth = Math.max(240, wrapper.clientWidth || 900);
        const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
        const scale = Math.min(2.8, Math.max(1, (cssWidth * pixelRatio) / baseViewport.width));
        const viewport = page.getViewport({ scale });

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        if (!cancelled) setState("ready");
      } catch (error) {
        if (!cancelled) {
          console.error(`E-paper PDF page ${pageNumber} could not be rendered.`, error);
          setState("error");
        }
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [url, pageNumber]);

  return (
    <div
      ref={wrapperRef}
      className={`epaper-pdf-canvas ${className}`.trim()}
      data-state={state}
      aria-label={`${label} ${pageNumber}`}
      aria-busy={state === "loading"}
    >
      <canvas ref={canvasRef} className="epaper-pdf-canvas-element" />
      {state === "loading" && <div className="epaper-pdf-canvas-message">अखबार का पृष्ठ लोड हो रहा है…</div>}
      {state === "error" && <div className="epaper-pdf-canvas-message is-error">पृष्ठ अभी लोड नहीं हो पाया। मूल PDF खोलें।</div>}
    </div>
  );
}
