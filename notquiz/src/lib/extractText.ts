import { extractPdfText } from "./pdfText";
import { imageFileToJpegDataUrl } from "./imagePrep";

export type FileKind = "pdf" | "image" | "text";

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

const MAX_MB: Record<FileKind, number> = { pdf: 30, image: 25, text: 2 };
const IMAGE_ENDPOINT = "/api/extract-image";
const IMAGE_TIMEOUT_MS = 70_000;

/** Decides how a picked file is handled; null = not supported. */
export function fileKind(file: { name: string; type: string }): FileKind | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("image/") || /\.(jpe?g|png|webp)$/.test(name)) return "image";
  if (file.type === "text/plain" || name.endsWith(".txt")) return "text";
  return null;
}

/** Sends a prepared photo to our server, which transcribes it with a vision model. */
export async function requestImageText(dataUrl: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(IMAGE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl }),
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
  if (typeof text !== "string" || !text.trim()) throw new ExtractError("image_no_text");
  return text.trim();
}

/**
 * Extracts study-note text from an uploaded file.
 *  - PDF:   in the browser with pdf.js (all pages)
 *  - image: downscaled in the browser, transcribed by /api/extract-image
 *  - .txt:  read as-is
 * Always throws an ExtractError so the UI can show a precise, localised message.
 */
export async function extractFromFile(file: File, kind: FileKind): Promise<string> {
  if (file.size > MAX_MB[kind] * 1024 * 1024) throw new ExtractError("too_large", MAX_MB[kind]);

  if (kind === "text") {
    const text = (await file.text().catch(() => "")).trim();
    if (!text) throw new ExtractError("read_failed");
    return text;
  }

  if (kind === "pdf") {
    let text: string;
    try {
      text = await extractPdfText(await file.arrayBuffer());
    } catch (e) {
      console.warn("PDF text extraction failed:", e);
      throw new ExtractError("read_failed");
    }
    if (!text) throw new ExtractError("pdf_no_text"); // scanned pages: images only, no text layer
    return text;
  }

  let dataUrl: string;
  try {
    dataUrl = await imageFileToJpegDataUrl(file);
  } catch (e) {
    console.warn("Image could not be prepared:", e);
    throw new ExtractError("read_failed");
  }
  return requestImageText(dataUrl);
}
