import type { LangCode, UiLabels } from "../lib/types";
import { langName } from "../lib/i18n";
import { cn } from "../utils/cn";

interface Props {
  labels: UiLabels;
  lang: LangCode;
  notes: string;
  setNotes: (v: string) => void;
  count: number;
  setCount: (v: number) => void;
  error: string | null;
  loading: boolean;
  onGenerate: () => void;
  onSampleTr: () => void;
  onSampleEn: () => void;
}

export function SetupScreen(p: Props) {
  const { labels: L } = p;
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
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
        <div className="mt-2 flex flex-wrap gap-2">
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
            disabled={p.loading}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {p.loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                {L.generatingBtn}
              </>
            ) : (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
