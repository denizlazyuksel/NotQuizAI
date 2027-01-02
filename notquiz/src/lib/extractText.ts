import { extractPdfText } from "./pdfText";
import { renderPdfPages } from "./pdfPages";
import type { RenderedPages } from "./pdfPages";
import { imageFileToJpegDataUrl } from "./imagePrep";

export type FileKind = "pdf" | "image" | "text";

/** What the upload is doing right now (drives the spinner line). */
export type ExtractStage = "pdf" | "figures" | "image";

export type ExtractErrorCode =
  | "unsupported"
  | "too_large"
  | "pdf_no_text"
  | "read_failed"
  | "image_unavailable"
  | "image_no_text";

export class ExtractError extends Error {
  code: ExtractErrorCode;
  maxMb?: number;
  constructor(code: ExtractErrorCode, maxMb?: number) {
    super(code);
    this.name = "ExtractError";
    this.code = code;
    this.maxMb = maxMb;
  }
}

/** How the diagrams and figures of a PDF were handled. */
export interface VisualInfo {
  status: "added" | "none" | "unavailable";
  /** Pages that were rendered and sent for visual reading. */
  pagesRead: number;
  /** Pages in the whole PDF. */
  totalPages: number;
}

export interface ExtractResult {
  text: string;
  visual?: VisualInfo;
}

const MAX_MB: Record<FileKind, number> = { pdf: 30, image: 25, text: 2 };
const VISION_ENDPOINT = "/api/extract-image";
/** Two model calls may run for a 5-page PDF on a fallback model. */
const VISION_TIMEOUT_MS = 90_000;

export type VisionMode = "transcribe" | "figures";

/** Decides how a picked file is handled; null = not supported. */
export function fileKind(file: { name: string; type: string }): FileKind | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("image/") || /\.(jpe?g|png|webp)$/.test(name)) return "image";
  if (file.type === "text/plain" || name.endsWith(".txt")) return "text";
  return null;
}

/**
 * Sends one or more page images to our server, which reads them with a vision model.
 * "transcribe" returns the text; "figures" returns only the diagram/chart/table descriptions
 * and may return "" when there are none.
 */
export async function requestVision(images: string[], mode: VisionMode): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VISION_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(VISION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images, mode }),
      signal: controller.signal,
    });
  } catch {
    throw new ExtractError("image_unavailable"); // offline, timeout, blocked
  } finally {
    clearTimeout(timer);
  }

  const isJson = (res.headers.get("content-type") ?? "").includes("application/json");
  if (res.status === 422) throw new ExtractError("image_no_text");
  if (res.status === 400 || res.status === 413) throw new ExtractError("read_failed");
  // 404 / HTML = endpoint not deployed; 502 / 503 = provider down or no key configured.
  if (!res.ok || !isJson) throw new ExtractError("image_unavailable");

  const data: unknown = await res.json().catch(() => null);
  const text = (data as { text?: unknown } | null)?.text;
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean) {
    if (mode === "figures") return "";
    throw new ExtractError("image_no_text");
  }
  return clean;
}

/**
 * PDF: the text layer is read in the browser (all pages), and the first pages are also
 * rendered to images so diagrams, charts, tables and figures are read by the vision model.
 * Scanned PDFs (no text layer) are read entirely from the page images.
 */
async function extractPdf(file: File, onStage?: (s: ExtractStage) => void): Promise<ExtractResult> {
  const bytes = await file.arrayBuffer();

  onStage?.("pdf");
  let text = "";
  try {
    text = await extractPdfText(bytes);
  } catch (e) {
    console.warn("PDF text layer could not be read:", e);
  }

  let pages: RenderedPages | null = null;
  try {
    pages = await renderPdfPages(bytes);
  } catch (e) {
    console.warn("PDF pages could not be rendered:", e);
  }

  if (!pages) {
    if (!text) throw new ExtractError("read_failed");
    return { text, visual: { status: "unavailable", pagesRead: 0, totalPages: 0 } };
  }

  const { images, totalPages } = pages;
  const pagesRead = images.length;

  if (!text) {
    // Scanned PDF: the page images are the only source of text.
    onStage?.("image");
    try {
      const transcript = await requestVision(images, "transcribe");
      return { text: transcript, visual: { status: "added", pagesRead, totalPages } };
    } catch (e) {
      if (e instanceof ExtractError && e.code === "image_no_text") throw new ExtractError("pdf_no_text");
      throw e;
    }
  }

  onStage?.("figures");
  try {
    const figures = await requestVision(images, "figures");
    return {
      text: figures ? `${text}\n\n${figures}` : text,
      visual: { status: figures ? "added" : "none", pagesRead, totalPages },
    };
  } catch (e) {
    console.warn("Diagrams and figures could not be read; keeping the text only:", e);
    return { text, visual: { status: "unavailable", pagesRead, totalPages } };
  }
}

/**
 * Extracts study-note text from an uploaded file.
 *  - PDF:   text layer in the browser + diagrams/figures from the first pages
 *  - image: downscaled in the browser, transcribed by /api/extract-image
 *  - .txt:  read as-is
 * Always throws an ExtractError so the UI can show a precise, localised message.
 */
export async function extractFromFile(
  file: File,
  kind: FileKind,
  onStage?: (s: ExtractStage) => void,
): Promise<ExtractResult> {
  if (file.size > MAX_MB[kind] * 1024 * 1024) throw new ExtractError("too_large", MAX_MB[kind]);

  if (kind === "text") {
    const text = (await file.text().catch(() => "")).trim();
    if (!text) throw new ExtractError("read_failed");
    return { text };
  }

  if (kind === "pdf") return extractPdf(file, onStage);

  onStage?.("image");
  let dataUrl: string;
  try {
    dataUrl = await imageFileToJpegDataUrl(file);
  } catch (e) {
    console.warn("Image could not be prepared:", e);
    throw new ExtractError("read_failed");
  }
  return { text: await requestVision([dataUrl], "transcribe") };
}
