"use client";

import { useEffect, useRef, useState } from "react";
import { loadPublicEpaperPdf } from "@/lib/epaper-pdf-client";

export function EpaperPdfCanvas({
  url,
  pageNumber = 1,
  className = "",
  label = "ई-पेपर पृष्ठ",
  highQuality = false,
  renderScaleKey = 1,
}: {
  url: string;
  pageNumber?: number;
  className?: string;
  label?: string;
  /** Use a higher, zoom-aware render density for the full mobile PDF reader only. */
  highQuality?: boolean;
  /** Re-render already-visible pages when the mobile reader zoom level changes. */
  renderScaleKey?: number;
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

        // Full mobile PDF pages are rendered at the phone's native pixel density
        // (up to 3x) so small Hindi text stays crisp. Zoom changes widen the page
        // container and trigger a fresh render from the original PDF vector data.
        const pixelRatio = highQuality
          ? Math.min(3, Math.max(1, window.devicePixelRatio || 1))
          : Math.min(2, window.devicePixelRatio || 1);
        let scale = Math.max(1, (cssWidth * pixelRatio) / baseViewport.width);

        if (highQuality) {
          // Keep very large zoomed pages within a safe mobile canvas memory budget.
          const maxCanvasPixels = 10_000_000;
          const estimatedPixels = baseViewport.width * baseViewport.height * scale * scale;
          if (estimatedPixels > maxCanvasPixels) {
            scale *= Math.sqrt(maxCanvasPixels / estimatedPixels);
          }
        } else {
          // Preserve the existing rendering density for clipping-mode fallback pages.
          scale = Math.min(2.8, scale);
        }

        const viewport = page.getViewport({ scale });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = "100%";
        canvas.style.height = "auto";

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
  }, [url, pageNumber, highQuality, renderScaleKey]);

  return (
    <div
      ref={wrapperRef}
      className={`epaper-pdf-canvas ${className}`.trim()}
      data-state={state}
      aria-label={`${label} ${pageNumber}`}
      aria-busy={state === "loading"}
      data-render-scale={renderScaleKey}
    >
      <canvas ref={canvasRef} className="epaper-pdf-canvas-element" />
      {state === "loading" && <div className="epaper-pdf-canvas-message">अखबार का पृष्ठ लोड हो रहा है…</div>}
      {state === "error" && <div className="epaper-pdf-canvas-message is-error">पृष्ठ अभी लोड नहीं हो पाया। मूल PDF खोलें।</div>}
    </div>
  );
}
