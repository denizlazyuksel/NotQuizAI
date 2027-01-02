/**
 * Client-side PDF text extraction with pdf.js (pdfjs-dist).
 *
 * The pdf.js worker is loaded from cdnjs instead of being bundled, so Vite has
 * no worker to bundle. The worker version MUST equal the installed pdfjs-dist
 * version (pdf.js refuses to run otherwise), so the URL is derived from
 * `pdfjs.version`; pdfjs-dist is pinned to exactly 4.4.168 in package.json, which
 * gives https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs
 */

export function pdfWorkerUrl(version: string): string {
  return `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.mjs`;
}

/** The subset of a pdf.js text item that the layout logic needs. */
export interface PdfTextItem {
  str: string;
  hasEOL?: boolean;
  /** [a, b, c, d, x, y] — x/y are the item's position on the page (y grows upwards). */
  transform?: number[];
  width?: number;
  height?: number;
}

/** Minimal structural view of a pdf.js document (lets the logic be tested without a browser). */
export interface PdfDocumentLike {
  numPages: number;
  getPage(n: number): Promise<{
    getTextContent(): Promise<{ items: unknown[] }>;
    cleanup?: () => unknown;
  }>;
}

interface Line {
  text: string;
  left: number;
  right: number;
  y: number;
  height: number;
}

function isTextItem(item: unknown): item is PdfTextItem {
  return !!item && typeof item === "object" && typeof (item as { str?: unknown }).str === "string";
}

/** Groups pdf.js text items into visual lines. */
export function itemsToLines(items: PdfTextItem[]): Line[] {
  const lines: Line[] = [];
  let parts: string[] = [];
  let left = Infinity;
  let right = -Infinity;
  let y = NaN;
  let height = 0;

  const flush = () => {
    const text = parts.join("").replace(/\s+/g, " ").trim();
    if (text) lines.push({ text, left, right, y, height });
    parts = [];
    left = Infinity;
    right = -Infinity;
    y = NaN;
    height = 0;
  };

  for (const item of items) {
    const x = item.transform?.[4] ?? 0;
    const itemY = item.transform?.[5] ?? 0;
    const h = item.height ?? 0;
    // Backup for producers that do not mark line ends: a clear vertical jump starts a new line.
    if (item.str.trim() && !Number.isNaN(y) && Math.abs(itemY - y) > Math.max(height, h, 1) * 0.6) flush();
    if (item.str) {
      parts.push(item.str);
      if (item.str.trim()) {
        if (Number.isNaN(y)) y = itemY;
        left = Math.min(left, x);
        right = Math.max(right, x + (item.width ?? 0));
        height = Math.max(height, h);
      }
    }
    if (item.hasEOL) flush();
  }
  flush();
  return lines;
}

const SENTENCE_END_RE = /[.!?:;…。！？：；]["'”’»)\]]*$/;
const LIST_ITEM_RE = /^([-*•▪◦●○■□–—>]|\d{1,3}[.)]|[A-Za-z][.)])\s/;

/**
 * Turns the lines of one page into text. A line was wrapped by the page layout
 * (rather than ended on purpose) when the first word of the next line would not
 * have fitted after it — such lines are joined so sentences stay whole. Headings,
 * list items, table rows and paragraph ends keep their own lines.
 */
export function linesToText(lines: Line[]): string {
  if (lines.length === 0) return "";
  const blockRight = Math.max(...lines.map((l) => l.right));

  let out = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    out += line.text;
    if (!next) break;

    const lineHeight = Math.max(line.height, next.height, 1);
    const movesUp = next.y > line.y + lineHeight; // new column or out-of-order block
    const paragraphGap = line.y - next.y > lineHeight * 1.9;
    // Estimated width the next line's first word (plus a space) would have needed on this line.
    const nextCharWidth = (next.right - next.left) / Math.max(next.text.length, 1);
    const nextFirstWord = next.text.split(" ", 1)[0];
    const neededWidth = nextCharWidth * (nextFirstWord.length + 1) * 0.9;
    const wrapped =
      line.right + neededWidth >= blockRight &&
      !SENTENCE_END_RE.test(line.text) &&
      !LIST_ITEM_RE.test(next.text) &&
      !movesUp &&
      !paragraphGap;

    if (wrapped) {
      // "infor-" + "mation" -> "information"; otherwise join with a space.
      if (/\p{L}-$/u.test(line.text) && /^\p{Ll}/u.test(next.text)) out = out.slice(0, -1);
      else out += " ";
    } else {
      out += paragraphGap || movesUp ? "\n\n" : "\n";
    }
  }
  return out;
}

/** Extracts the text of every page of an opened pdf.js document. */
export async function extractTextFromDocument(
  doc: PdfDocumentLike,
  onPage?: (page: number, total: number) => void,
): Promise<string> {
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    onPage?.(n, doc.numPages);
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = linesToText(itemsToLines(content.items.filter(isTextItem)));
    if (text) pages.push(text);
    page.cleanup?.();
  }
  return pages
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Browser entry point: reads a PDF file's bytes and returns the text of all its pages. */
export async function extractPdfText(
  data: ArrayBuffer,
  onPage?: (page: number, total: number) => void,
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl(pdfjs.version);
  // pdf.js takes ownership of the bytes it is given: hand it a copy so the caller's buffer stays usable.
  const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isEvalSupported: false });
  try {
    const doc = await task.promise;
    return await extractTextFromDocument(doc, onPage);
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
