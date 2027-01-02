import { useState } from "react";
import type { QuizQuestion, UiLabels } from "../lib/types";
import { langName } from "../lib/i18n";
import type { LangCode } from "../lib/types";
import { getShareLabels } from "../lib/i18n-share";
import { getV2Labels } from "../lib/i18n-v2";
import { ShareButton, ShareFallback, useShareLink } from "./ShareLink";
import { cn } from "../utils/cn";

interface Props {
  labels: UiLabels;
  lang: LangCode;
  quiz: QuizQuestion[];
  /** Shown when the quiz did not come from the AI endpoint (built-in generator was used). */
  notice?: string | null;
  /** Called once per question with whether the chosen option was correct (feeds the global stats). */
  onAnswer?: (isCorrect: boolean) => void;
  onFinish: (answers: (number | null)[]) => void;
  onQuit: () => void;
}

const LETTERS = ["A", "B", "C", "D"];

export function QuizScreen(p: Props) {
  const { labels: L, quiz } = p;
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(quiz.length).fill(null));

  const S = getShareLabels(p.lang);
  const V = getV2Labels(p.lang);
  const shareLink = useShareLink(quiz, p.lang);

  const q = quiz[idx];
  const answered = selected !== null;

  const select = (i: number) => {
    if (answered) return;
    setSelected(i);
    p.onAnswer?.(i === q.answerIndex);
    setAnswers((prev) => {
      const next = [...prev];
      next[idx] = i;
      return next;
    });
  };

  const next = () => {
    if (idx + 1 < quiz.length) {
      setIdx(idx + 1);
      setSelected(null);
      setShowHint(false);
    } else {
      p.onFinish(answers);
    }
  };

  const optionClass = (i: number) => {
    const base =
      "flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-medium transition";
    if (!answered) {
      return cn(base, "border-slate-200 bg-white text-slate-700 hover:border-violet-400 hover:bg-violet-50");
    }
    if (i === q.answerIndex) {
      return cn(base, "border-emerald-400 bg-emerald-50 text-emerald-900");
    }
    if (i === selected) {
      return cn(base, "border-red-300 bg-red-50 text-red-800");
    }
    return cn(base, "border-slate-100 bg-slate-50 text-slate-400");
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-xl shadow-indigo-100 backdrop-blur sm:p-8">
        {/* header */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-lg font-bold text-transparent">
              {L.appTitle}
            </span>
            <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700">
              {langName(p.lang)}
            </span>
          </div>
          <span className="text-sm font-semibold text-slate-500">{L.progress(idx + 1, quiz.length)}</span>
        </div>
        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500"
            style={{ width: `${((idx + (answered ? 1 : 0)) / quiz.length) * 100}%` }}
          />
        </div>

        {p.notice && (
          <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
            {p.notice}
          </div>
        )}

        {/* question */}
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-violet-500">{L.questionLabel}</div>
        <h2 className="mb-1 text-xl font-bold leading-snug text-slate-900">{q.question}</h2>
        <p className="mb-4 text-xs text-slate-400">{L.optionsLabel}</p>

        {/* options */}
        <div className="space-y-2.5">
          {q.options.map((opt, i) => (
            <button key={i} type="button" onClick={() => select(i)} disabled={answered} className={optionClass(i)}>
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                  !answered && "bg-violet-100 text-violet-700",
                  answered && i === q.answerIndex && "bg-emerald-500 text-white",
                  answered && i === selected && i !== q.answerIndex && "bg-red-400 text-white",
                  answered && i !== q.answerIndex && i !== selected && "bg-slate-200 text-slate-400",
                )}
              >
                {answered && i === q.answerIndex ? "✓" : answered && i === selected && i !== q.answerIndex ? "✗" : LETTERS[i]}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          ))}
        </div>

        {/* hint: available from the moment the question loads, before any option is chosen */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            aria-expanded={showHint}
            data-testid="hint-toggle"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
            </svg>
            {showHint ? L.hideHint : V.needHint}
          </button>
          {showHint && (
            <div data-testid="hint-text" className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span className="font-semibold">{L.hintLabel}: </span>
              {q.hint}
            </div>
          )}
        </div>

        {/* feedback */}
        {answered && (
          <div className="mt-5 space-y-3">
            <div
              className={cn(
                "rounded-xl px-4 py-2.5 text-sm font-semibold",
                selected === q.answerIndex ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600",
              )}
            >
              {selected === q.answerIndex ? `✓ ${L.correctLabel}` : `✗ ${L.incorrectLabel}`}
              {selected !== q.answerIndex && (
                <span className="ml-2 font-normal text-slate-500">
                  {L.correctAnswerLabel}: {q.options[q.answerIndex]}
                </span>
              )}
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
              <span className="font-semibold">{L.explanationLabel}: </span>
              {q.explanation}
            </div>
          </div>
        )}

        {/* footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={p.onQuit}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              ← {L.backBtn}
            </button>
            <ShareButton labels={S} status={shareLink.status} onClick={shareLink.share} />
          </div>
          {answered && (
            <button
              type="button"
              onClick={next}
              className="rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:from-violet-700 hover:to-indigo-700"
            >
              {idx + 1 < quiz.length ? L.nextBtn : L.resultsBtn} →
            </button>
          )}
        </div>
        <ShareFallback labels={S} status={shareLink.status} url={shareLink.url} />
      </div>
    </div>
  );
}
