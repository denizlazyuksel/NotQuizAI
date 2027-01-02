import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import type { LangCode, QuizQuestion } from "./types";
import { detectLanguage, SUPPORTED_LANGS } from "./i18n";

/**
 * Shareable quiz links.
 *
 * The whole quiz (questions, 4 options, correct answer, hints, explanations and
 * language) is packed into JSON, compressed with lz-string's URL-safe encoding
 * and put in the `?q=` query parameter. Opening such a link rebuilds the quiz in
 * the browser — no notes and no API call are involved.
 */

export const SHARE_PARAM = "q";

const VERSION = 1;
/** Links longer than this are ignored (a 10-question quiz is roughly 2-4 thousand characters). */
const MAX_PARAM_CHARS = 16_000;
const MAX_QUESTIONS = 50;
const MAX_TEXT_CHARS = 2_000;

/** Compact on-the-wire shape: [question, options, answerIndex, hint, explanation]. */
type PackedQuestion = [string, string[], number, string, string];

interface Payload {
  v: number;
  l: string;
  q: PackedQuestion[];
}

export interface SharedQuiz {
  quiz: QuizQuestion[];
  lang: LangCode;
}

export type SharedLoad = { kind: "none" } | { kind: "invalid" } | ({ kind: "ok" } & SharedQuiz);

export function encodeQuiz(quiz: QuizQuestion[], lang: LangCode): string {
  const payload: Payload = {
    v: VERSION,
    l: lang,
    q: quiz.map((q) => [q.question, q.options, q.answerIndex, q.hint, q.explanation]),
  };
  return compressToEncodedURIComponent(JSON.stringify(payload));
}

function isText(v: unknown, allowEmpty: boolean): v is string {
  return typeof v === "string" && v.length <= MAX_TEXT_CHARS && (allowEmpty || v.trim().length > 0);
}

function unpackQuestion(item: unknown): QuizQuestion | null {
  if (!Array.isArray(item) || item.length !== 5) return null;
  const [question, options, answerIndex, hint, explanation] = item as unknown[];
  if (!isText(question, false)) return null;
  if (!Array.isArray(options) || options.length !== 4 || !options.every((o) => isText(o, false))) return null;
  if (typeof answerIndex !== "number" || !Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) return null;
  if (!isText(hint, true) || !isText(explanation, true)) return null;
  return { question, options: options as string[], answerIndex, hint, explanation };
}

/**
 * Rebuilds a quiz from the value of the `?q=` parameter.
 * The value comes from a URL, so it is treated as untrusted: anything that is
 * not exactly a well-formed quiz yields null (never a partial quiz).
 */
export function decodeQuiz(param: string): SharedQuiz | null {
  if (!param || param.length > MAX_PARAM_CHARS) return null;
  let payload: unknown;
  try {
    const json: string | null = decompressFromEncodedURIComponent(param);
    if (!json) return null;
    payload = JSON.parse(json);
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object") return null;
  const { v, l, q } = payload as Partial<Payload>;
  if (v !== VERSION || !Array.isArray(q) || q.length === 0 || q.length > MAX_QUESTIONS) return null;

  const quiz: QuizQuestion[] = [];
  for (const item of q) {
    const question = unpackQuestion(item);
    if (!question) return null;
    quiz.push(question);
  }

  const known = SUPPORTED_LANGS.find((s) => s.code === l);
  const lang = known ? known.code : detectLanguage(quiz.map((x) => x.question).join(" "));
  return { quiz, lang };
}

/** The full link for a quiz: the current page address (without query/hash) plus `?q=...`. */
export function buildShareUrl(quiz: QuizQuestion[], lang: LangCode, pageUrl: string = window.location.href): string {
  return `${pageUrl.split(/[?#]/)[0]}?${SHARE_PARAM}=${encodeQuiz(quiz, lang)}`;
}

/** Reads a shared quiz from a query string such as `window.location.search`. */
export function readSharedQuiz(search: string): SharedLoad {
  const param = new URLSearchParams(search).get(SHARE_PARAM);
  if (param === null) return { kind: "none" };
  const shared = decodeQuiz(param);
  return shared ? { kind: "ok", ...shared } : { kind: "invalid" };
}

/** Removes `?q=` from the address bar (without reloading) so a refresh does not reopen the shared quiz. */
export function clearShareParam(): void {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(SHARE_PARAM)) return;
    url.searchParams.delete(SHARE_PARAM);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Non-standard page address (e.g. an embedded preview): nothing to clean up.
  }
}

/**
 * Copies text to the clipboard. Returns false when the browser refuses (no
 * permission, insecure page, embedded frame), so the caller can show the link
 * for manual copying instead of claiming success.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}
