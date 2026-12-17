import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";

type PdfJsModule = typeof import("pdfjs-dist");

let pdfJsPromise: Promise<PdfJsModule> | null = null;
const documents = new Map<string, Promise<PDFDocumentProxy>>();

function publicProxyUrl(downloadUrl: string): string {
  return `/api/public/epaper-pdf?url=${encodeURIComponent(downloadUrl)}`;
}

/**
 * Load a public e-paper through a same-origin proxy. PDF.js uses fetch/XHR and
 * therefore cannot rely on the browser's native cross-origin PDF viewer/CORS.
 * The proxy checks that the Storage object belongs to a published e-paper.
 */
export function loadPublicEpaperPdf(downloadUrl: string): Promise<PDFDocumentProxy> {
  const proxyUrl = publicProxyUrl(downloadUrl);
  const cached = documents.get(proxyUrl);
  if (cached) return cached;

  const pending = (async () => {
    pdfJsPromise ??= import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      return pdfjs;
    });

    const pdfjs = await pdfJsPromise;
    const task = pdfjs.getDocument({
      url: proxyUrl,
    });
    return task.promise;
  })();

  documents.set(proxyUrl, pending);
  void pending.catch(() => {
    if (documents.get(proxyUrl) === pending) documents.delete(proxyUrl);
  });
  return pending;
}
