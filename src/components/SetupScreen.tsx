import { useRef, useState } from "react";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { LangCode, UiLabels } from "../lib/types";
import { langName } from "../lib/i18n";
import { getUploadLabels } from "../lib/i18n-upload";
import type { UploadLabels } from "../lib/i18n-upload";
import { getV2Labels } from "../lib/i18n-v2";
import type { V2Labels } from "../lib/i18n-v2";
import { ExtractError, extractFromFile, fileKind } from "../lib/extractText";
import type { ExtractErrorCode, ExtractStage, VisualInfo } from "../lib/extractText";
import { AI_NOTES_LIMIT } from "../lib/quizApi";
import type { Difficulty } from "../lib/quizApi";
import { combineContent } from "../lib/attachments";
import type { Attachment } from "../lib/attachments";
import { cn } from "../utils/cn";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

interface Props {
  labels: UiLabels;
  lang: LangCode;
  notes: string;
  setNotes: Dispatch<SetStateAction<string>>;
  attachments: Attachment[];
  setAttachments: Dispatch<SetStateAction<Attachment[]>>;
  count: number;
  setCount: (v: number) => void;
  difficulty: Difficulty;
  setDifficulty: (v: Difficulty) => void;
  error: string | null;
  loading: boolean;
  onGenerate: () => void;
  onSampleTr: () => void;
  onSampleEn: () => void;
}

/** What is being extracted right now (drives the spinner line). */
interface Busy {
  kind: ExtractStage;
  index: number;
  total: number;
}

/**
 * Outcome of the last upload. Stored as a code, not as text, so the message is
 * rendered in whatever language the UI has switched to after the notes arrived.
 */
type UploadResult =
  | { ok: true; visual?: VisualInfo; attached: boolean }
  | { ok: false; code: ExtractErrorCode; maxMb?: number };

let attachmentSeq = 0;
function newAttachmentId(): string {
  attachmentSeq += 1;
  return `att-${Date.now()}-${attachmentSeq}`;
}

function errorText(U: UploadLabels, r: { code: ExtractErrorCode; maxMb?: number }): string {
  switch (r.code) {
    case "unsupported":
      return U.errUnsupported;
    case "too_large":
      return U.errTooLarge(r.maxMb ?? 0);
    case "pdf_no_text":
      return U.errPdfNoText;
    case "image_unavailable":
      return U.errImageUnavailable;
    case "image_no_text":
      return U.errImageNoText;
    case "read_failed":
      return U.errReadFailed;
  }
}

function busyText(U: UploadLabels, V: V2Labels, kind: ExtractStage): string {
  if (kind === "pdf") return U.extractingPdf;
  if (kind === "figures") return V.readingFigures;
  return U.extractingImage;
}

/** Status lines about diagrams/figures for a successfully read PDF. */
function visualLines(V: V2Labels, v: VisualInfo | undefined): { tone: "ok" | "warn"; text: string }[] {
  if (!v) return [];
  const lines: { tone: "ok" | "warn"; text: string }[] = [];
  if (v.status === "added") lines.push({ tone: "ok", text: V.figuresAdded });
  if (v.status === "unavailable") lines.push({ tone: "warn", text: V.figuresUnavailable });
  if (v.pagesRead > 0 && v.totalPages > v.pagesRead) lines.push({ tone: "warn", text: V.pagesLimited(v.pagesRead, v.totalPages) });
  return lines;
}

function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("h-4 w-4 animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}

function AttachmentChip({ a, V, onRemove }: { a: Attachment; V: V2Labels; onRemove: () => void }) {
  const isPdf = a.kind === "pdf";
  const pageBadge = isPdf && a.totalPages ? V.pagesCount(a.totalPages) : null;
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-white py-1.5 pl-1.5 pr-1.5 shadow-sm">
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
          isPdf ? "bg-rose-100 text-rose-600" : "bg-sky-100 text-sky-600",
        )}
        aria-hidden="true"
      >
        {isPdf ? (
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M8 13h8M8 17h5" />
          </svg>
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="9" cy="10" r="2" />
            <path d="M21 16l-5-5-8 8" />
          </svg>
        )}
      </span>
      <span className="min-w-0 truncate text-sm font-semibold text-slate-800" title={a.name}>
        {a.name}
      </span>
      <span className="shrink-0 rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
        {isPdf ? "PDF" : V.typeImage}
      </span>
      {pageBadge && (
        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{pageBadge}</span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={V.removeFile(a.name)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-slate-400 transition hover:bg-red-50 hover:text-red-600"
      >
        ×
      </button>
    </span>
  );
}

export function SetupScreen(p: Props) {
  const { labels: L } = p;
  const U = getUploadLabels(p.lang);
  const V = getV2Labels(p.lang);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  const extracting = busy !== null;
  // Everything that will be sent: attachments plus typed notes.
  const totalChars = combineContent(p.attachments, p.notes).length;
  const tooLong = totalChars > AI_NOTES_LIMIT;

  const difficultyLabel = (d: Difficulty): string => (d === "easy" ? V.easy : d === "hard" ? V.hard : V.medium);

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // lets the same file be picked again
    if (files.length === 0 || extracting) return;

    setResult(null);
    let added = 0;
    let attached = false;
    let failure: UploadResult | null = null;
    let visual: VisualInfo | undefined;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const kind = fileKind(file);
      if (!kind) {
        failure = { ok: false, code: "unsupported" };
        continue;
      }
      const index = i + 1;
      const total = files.length;
      if (kind !== "text") setBusy({ kind: kind === "pdf" ? "pdf" : "image", index, total });
      try {
        const extracted = await extractFromFile(file, kind, (stage) => setBusy({ kind: stage, index, total }));
        if (kind === "text") {
          // Plain .txt files are still appended to the notes, as before.
          const text = extracted.text;
          p.setNotes((prev) => (prev.trim() ? `${prev.replace(/\s+$/, "")}\n\n${text}` : text));
        } else {
          // PDFs and images become attachments; the notes textarea is left alone.
          const pages = extracted.visual && extracted.visual.totalPages > 0 ? extracted.visual.totalPages : undefined;
          const attachment: Attachment = {
            id: newAttachmentId(),
            name: file.name,
            kind,
            text: extracted.text,
            totalPages: pages,
            visual: extracted.visual,
          };
          p.setAttachments((prev) => [...prev, attachment]);
          attached = true;
        }
        if (extracted.visual) visual = extracted.visual;
        added++;
      } catch (err) {
        failure =
          err instanceof ExtractError
            ? { ok: false, code: err.code, maxMb: err.maxMb }
            : { ok: false, code: "read_failed" };
      }
    }

    setBusy(null);
    setResult(failure ?? (added > 0 ? { ok: true, visual, attached } : null));
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-xl shadow-indigo-100 backdrop-blur sm:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
              {L.appTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{L.appTagline}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" />
            </svg>
            {L.detectedLang}: <strong>{langName(p.lang)}</strong>
          </span>
        </div>

        <label htmlFor="notes" className="mb-1.5 block text-sm font-semibold text-slate-700">
          {L.notesLabel}
        </label>
        <textarea
          id="notes"
          value={p.notes}
          onChange={(e) => p.setNotes(e.target.value)}
          rows={12}
          placeholder={L.notesPlaceholder}
          className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-inner outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
        />

        {tooLong && (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {U.notesTooLong(new Intl.NumberFormat(p.lang).format(AI_NOTES_LIMIT))}
          </p>
        )}

        {/* upload + samples */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <input
            ref={fileInput}
            type="file"
            accept=".txt,.pdf,image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
            data-testid="notes-file-input"
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={extracting || p.loading}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300 bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:border-violet-400 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-3" />
              <path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5" />
            </svg>
            {U.uploadBtn}
          </button>
          <span className="text-xs text-slate-500">{U.uploadHint}</span>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <button
              type="button"
              onClick={p.onSampleTr}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              {L.sampleTr}
            </button>
            <button
              type="button"
              onClick={p.onSampleEn}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              {L.sampleEn}
            </button>
          </div>
        </div>

        {/* attached PDFs and images: shown as pills, never pasted into the textarea */}
        {p.attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" data-testid="attachments">
            {p.attachments.map((a) => (
              <AttachmentChip
                key={a.id}
                a={a}
                V={V}
                onRemove={() => p.setAttachments((prev) => prev.filter((x) => x.id !== a.id))}
              />
            ))}
          </div>
        )}

        {/* extraction status */}
        <div role="status" aria-live="polite">
          {busy && (
            <p className="mt-3 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-medium text-violet-800">
              <Spinner className="shrink-0 text-violet-600" />
              <span>
                {busyText(U, V, busy.kind)}
                {busy.total > 1 ? ` (${busy.index}/${busy.total})` : ""}
              </span>
            </p>
          )}
          {!busy && result?.ok === true && (
            <>
              <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {result.attached ? V.attachedReady : U.extractedReview}
              </p>
              {visualLines(V, result.visual).map((line) => (
                <p
                  key={line.text}
                  className={cn(
                    "mt-2 rounded-xl border px-3 py-2 text-xs",
                    line.tone === "ok"
                      ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800",
                  )}
                >
                  {line.text}
                </p>
              ))}
            </>
          )}
          {!busy && result?.ok === false && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {errorText(U, result)}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-wrap items-end gap-6">
            {/* difficulty */}
            <div>
              <div id="difficulty-label" className="mb-1.5 text-sm font-semibold text-slate-700">
                {V.difficultyLabel}
              </div>
              <div
                role="radiogroup"
                aria-labelledby="difficulty-label"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              >
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={p.difficulty === d}
                    data-testid={`difficulty-${d}`}
                    onClick={() => p.setDifficulty(d)}
                    className={cn(
                      "rounded-lg px-3.5 py-1.5 text-sm font-semibold transition",
                      p.difficulty === d
                        ? "bg-white text-violet-700 shadow-sm ring-1 ring-violet-200"
                        : "text-slate-500 hover:text-slate-700",
                    )}
                  >
                    {difficultyLabel(d)}
                  </button>
                ))}
              </div>
            </div>

            {/* question count */}
            <div>
              <div className="mb-1.5 text-sm font-semibold text-slate-700">{L.countLabel}</div>
              <div className="flex gap-1.5">
                {[3, 5, 8, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={p.count === n}
                    onClick={() => p.setCount(n)}
                    className={cn(
                      "h-9 w-9 rounded-lg text-sm font-semibold transition",
                      p.count === n
                        ? "bg-violet-600 text-white shadow-md shadow-violet-200"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={p.onGenerate}
            disabled={p.loading || extracting}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {p.loading ? (
              <>
                <Spinner />
                {L.generatingBtn}
              </>
            ) : (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1M7.7 16.3l-2.1 2.1" />
                  <circle cx="12" cy="12" r="3.5" />
                </svg>
                {L.generateBtn}
              </>
            )}
          </button>
        </div>

        {p.error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {p.error}
          </div>
        )}
      </div>
    </div>
  );
}
