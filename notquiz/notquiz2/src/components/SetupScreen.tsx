import { useRef, useState } from "react";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { LangCode, UiLabels } from "../lib/types";
import { langName } from "../lib/i18n";
import { getUploadLabels } from "../lib/i18n-upload";
import type { UploadLabels } from "../lib/i18n-upload";
import { ExtractError, extractFromFile, fileKind } from "../lib/extractText";
import type { ExtractErrorCode } from "../lib/extractText";
import { AI_NOTES_LIMIT } from "../lib/quizApi";
import { cn } from "../utils/cn";

interface Props {
  labels: UiLabels;
  lang: LangCode;
  notes: string;
  setNotes: Dispatch<SetStateAction<string>>;
  count: number;
  setCount: (v: number) => void;
  error: string | null;
  loading: boolean;
  onGenerate: () => void;
  onSampleTr: () => void;
  onSampleEn: () => void;
}

/** What is being extracted right now (drives the spinner line). */
interface Busy {
  kind: "pdf" | "image";
  index: number;
  total: number;
}

/**
 * Outcome of the last upload. Stored as a code, not as text, so the message is
 * rendered in whatever language the UI has switched to after the notes arrived.
 */
type UploadResult = { ok: true } | { ok: false; code: ExtractErrorCode; maxMb?: number };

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

function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("h-4 w-4 animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}

export function SetupScreen(p: Props) {
  const { labels: L } = p;
  const U = getUploadLabels(p.lang);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  const extracting = busy !== null;
  const tooLong = p.notes.length > AI_NOTES_LIMIT;

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // lets the same file be picked again
    if (files.length === 0 || extracting) return;

    setResult(null);
    let added = 0;
    let failure: UploadResult | null = null;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const kind = fileKind(file);
      if (!kind) {
        failure = { ok: false, code: "unsupported" };
        continue;
      }
      if (kind !== "text") setBusy({ kind, index: i + 1, total: files.length });
      try {
        const text = await extractFromFile(file, kind);
        // Never overwrite what is already there: extracted text is appended below existing notes.
        p.setNotes((prev) => (prev.trim() ? `${prev.replace(/\s+$/, "")}\n\n${text}` : text));
        added++;
      } catch (err) {
        failure =
          err instanceof ExtractError
            ? { ok: false, code: err.code, maxMb: err.maxMb }
            : { ok: false, code: "read_failed" };
      }
    }

    setBusy(null);
    setResult(failure ?? (added > 0 ? { ok: true } : null));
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

        {/* extraction status */}
        <div role="status" aria-live="polite">
          {busy && (
            <p className="mt-3 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-medium text-violet-800">
              <Spinner className="shrink-0 text-violet-600" />
              <span>
                {busy.kind === "pdf" ? U.extractingPdf : U.extractingImage}
                {busy.total > 1 ? ` (${busy.index}/${busy.total})` : ""}
              </span>
            </p>
          )}
          {!busy && result?.ok === true && (
            <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {U.extractedReview}
            </p>
          )}
          {!busy && result?.ok === false && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {errorText(U, result)}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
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
