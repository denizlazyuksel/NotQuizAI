import type { LangCode, QuizQuestion, UiLabels } from "../lib/types";
import { getShareLabels } from "../lib/i18n-share";
import { ShareButton, ShareFallback, useShareLink } from "./ShareLink";
import { cn } from "../utils/cn";

interface Props {
  labels: UiLabels;
  lang: LangCode;
  quiz: QuizQuestion[];
  answers: (number | null)[];
  onAgain: () => void;
  onNewNotes: () => void;
}

export function ResultScreen(p: Props) {
  const { labels: L, quiz, answers } = p;
  const S = getShareLabels(p.lang);
  const shareLink = useShareLink(quiz, p.lang);
  const score = answers.filter((a, i) => a === quiz[i].answerIndex).length;
  const pct = quiz.length > 0 ? score / quiz.length : 0;
  const message = pct >= 0.8 ? L.resultExcellent : pct >= 0.5 ? L.resultGood : L.resultKeep;

  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="rounded-3xl border border-white/60 bg-white/80 p-6 shadow-xl shadow-indigo-100 backdrop-blur sm:p-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" className="stroke-slate-100" />
              <circle
                cx="60"
                cy="60"
                r={R}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                className={cn(pct >= 0.8 ? "stroke-emerald-500" : pct >= 0.5 ? "stroke-amber-500" : "stroke-red-400")}
                strokeDasharray={C}
                strokeDashoffset={C * (1 - pct)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-slate-900">
                {score}/{quiz.length}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{L.scoreLabel}</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{L.resultTitle}</h2>
          <p className="text-sm text-slate-500">{message}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={p.onAgain}
              className="rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:from-violet-700 hover:to-indigo-700"
            >
              ↻ {L.againBtn}
            </button>
            <button
              type="button"
              onClick={p.onNewNotes}
              className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
            >
              {L.newNotesBtn}
            </button>
            <ShareButton labels={S} status={shareLink.status} onClick={shareLink.share} size="lg" />
          </div>
          <div className="w-full">
            <ShareFallback labels={S} status={shareLink.status} url={shareLink.url} />
          </div>
        </div>

        {/* recap */}
        <div className="mt-8 space-y-3">
          {quiz.map((q, i) => {
            const a = answers[i];
            const ok = a === q.answerIndex;
            return (
              <div key={i} className={cn("rounded-2xl border p-4 text-sm", ok ? "border-emerald-200 bg-emerald-50/60" : "border-red-200 bg-red-50/60")}>
                <div className="flex items-start gap-2">
                  <span className={cn("mt-0.5 font-bold", ok ? "text-emerald-600" : "text-red-500")}>{ok ? "✓" : "✗"}</span>
                  <div>
                    <p className="font-semibold text-slate-800">{q.question}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {L.yourAnswerLabel}: <span className={ok ? "font-medium text-emerald-700" : "font-medium text-red-600"}>{a !== null ? q.options[a] : "—"}</span>
                      {a !== null && !ok && (
                        <> · {L.correctAnswerLabel}: <span className="font-medium text-emerald-700">{q.options[q.answerIndex]}</span></>
                      )}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600">
                      <span className="font-semibold">{L.explanationLabel}:</span> {q.explanation}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
