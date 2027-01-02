import { pdfWorkerUrl } from "./pdfText";

type PDFPageProxy = import("pdfjs-dist").PDFPageProxy;

/** Only the first pages are read visually: keeps the upload and the vision request small and fast. */
export const MAX_VISUAL_PAGES = 5;
/** Longest edge of a rendered page in CSS pixels — enough to read chart labels and small print. */
const PAGE_EDGE_PX = 1400;
/** Per-page JPEG budget in base64 characters. 5 pages at most stay under the server's 3.8M total. */
const PAGE_CHAR_BUDGET = 700_000;

export interface RenderedPages {
  /** JPEG data URLs of the first pages, in page order. */
  images: string[];
  /** Page count of the whole PDF. */
  totalPages: number;
}

/**
 * Draws the first pages of a PDF onto offscreen canvases (diagrams, charts,
 * tables and figures included) and returns them as compressed JPEG data URLs.
 */
export async function renderPdfPages(data: ArrayBuffer, maxPages: number = MAX_VISUAL_PAGES): Promise<RenderedPages> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl(pdfjs.version);
  // pdf.js takes ownership of the bytes it is given: hand it a copy so the caller's buffer stays usable.
  const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isEvalSupported: false });
  try {
    const doc = await task.promise;
    const count = Math.min(doc.numPages, maxPages);
    const images: string[] = [];
    for (let n = 1; n <= count; n++) {
      const page = await doc.getPage(n);
      try {
        images.push(await renderPage(page));
      } finally {
        page.cleanup();
      }
    }
    return { images, totalPages: doc.numPages };
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

async function renderPage(page: PDFPageProxy): Promise<string> {
  const base = page.getViewport({ scale: 1 });
  let scale = Math.min(2, PAGE_EDGE_PX / Math.max(base.width, base.height, 1));
  let quality = 0.8;

  for (let attempt = 0; attempt < 4; attempt++) {
    const viewport = page.getViewport({ scale });
    // Offscreen: the canvas is never attached to the document.
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas 2d context unavailable");

    // JPEG has no transparency: paint white first so transparent areas do not turn black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const url = canvas.toDataURL("image/jpeg", quality);
    canvas.width = 0; // release the bitmap memory
    canvas.height = 0;
    if (!url.startsWith("data:image/jpeg;base64,")) throw new Error("JPEG encoding failed");
    if (url.length <= PAGE_CHAR_BUDGET) return url;

    scale *= 0.8;
    quality = Math.max(0.5, quality - 0.1);
  }
  throw new Error("page could not be encoded within the size budget");
}
