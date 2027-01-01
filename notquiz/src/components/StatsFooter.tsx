import { cn } from "../utils/cn";

interface Props {
  label: string;
  /** null = the counter has not loaded or is unavailable; a dash is shown, never a made-up number. */
  count: number | null;
  locale: string;
}

export function StatsFooter({ label, count, locale }: Props) {
  const value = count === null ? "—" : new Intl.NumberFormat(locale).format(count);
  return (
    <footer className="mx-auto mt-6 flex w-full max-w-3xl items-center justify-center gap-2 text-xs text-slate-500">
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full transition-colors", count === null ? "bg-slate-300" : "bg-emerald-400")}
      />
      <p aria-live="polite">
        {label}: <span className="font-semibold tabular-nums text-slate-700">{value}</span>
      </p>
    </footer>
  );
}
