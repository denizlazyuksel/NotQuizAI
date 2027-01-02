import { Fragment } from "react";
import type { GlobalStats } from "../lib/statsApi";
import { cn } from "../utils/cn";

interface Props {
  labels: { statsQuizzes: string; statsQuestions: string; statsCorrect: string };
  /** null = not loaded or unavailable; dashes are shown, never made-up numbers. */
  stats: GlobalStats | null;
  locale: string;
}

export function StatsFooter({ labels, stats, locale }: Props) {
  const fmt = (n: number | undefined) => (n === undefined ? "—" : new Intl.NumberFormat(locale).format(n));
  const items = [
    { value: stats?.quizzes, label: labels.statsQuizzes },
    { value: stats?.questions, label: labels.statsQuestions },
    { value: stats?.correct, label: labels.statsCorrect },
  ];

  return (
    <footer className="mx-auto mt-6 flex w-full max-w-3xl items-center justify-center gap-2 text-xs text-slate-500">
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full transition-colors", stats === null ? "bg-slate-300" : "bg-emerald-400")}
      />
      <p aria-live="polite" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        {items.map((it, i) => (
          <Fragment key={it.label}>
            {i > 0 && (
              <span aria-hidden="true" className="text-slate-300">
                •
              </span>
            )}
            <span className="whitespace-nowrap">
              <span className="font-semibold tabular-nums text-slate-700">{fmt(it.value)}</span> {it.label}
            </span>
          </Fragment>
        ))}
      </p>
    </footer>
  );
}
