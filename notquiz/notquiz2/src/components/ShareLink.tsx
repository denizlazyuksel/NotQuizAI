import { useEffect, useRef, useState } from "react";
import type { LangCode, QuizQuestion } from "../lib/types";
import type { ShareLabels } from "../lib/i18n-share";
import { buildShareUrl, copyText } from "../lib/share";
import { cn } from "../utils/cn";

/** idle → (click) → "copied" for a moment, or "manual" when the browser blocked the clipboard. */
export type ShareStatus = "idle" | "copied" | "manual";

const COPIED_MS = 2500;

/** Builds the share link for the active quiz and copies it on demand. */
export function useShareLink(quiz: QuizQuestion[], lang: LangCode) {
  const [status, setStatus] = useState<ShareStatus>("idle");
  const [url, setUrl] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const share = async () => {
    const link = buildShareUrl(quiz, lang);
    setUrl(link);
    const copied = await copyText(link);
    window.clearTimeout(timer.current);
    if (copied) {
      setStatus("copied");
      timer.current = window.setTimeout(() => setStatus("idle"), COPIED_MS);
    } else {
      setStatus("manual"); // never claim "copied" when it was not
    }
  };

  return { status, url, share };
}

interface ButtonProps {
  labels: ShareLabels;
  status: ShareStatus;
  onClick: () => void;
  /** "sm" sits next to the Back button on the quiz; "lg" matches the result-screen buttons. */
  size?: "sm" | "lg";
}

export function ShareButton({ labels, status, onClick, size = "sm" }: ButtonProps) {
  const copied = status === "copied";
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid="share-quiz"
      className={cn(
        "inline-flex items-center justify-center gap-2 border text-sm transition",
        size === "lg" ? "rounded-2xl px-6 py-3 font-semibold" : "rounded-xl px-3.5 py-2.5 font-medium",
        copied
          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700",
      )}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        ) : (
          <>
            <path d="M10 13.5a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
            <path d="M14 10.5a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
          </>
        )}
      </svg>
      <span aria-live="polite">{copied ? labels.shareCopied : labels.shareBtn}</span>
    </button>
  );
}

/** Shown only when the clipboard was blocked: the link in a field the user can copy by hand. */
export function ShareFallback({ labels, status, url }: { labels: ShareLabels; status: ShareStatus; url: string }) {
  if (status !== "manual") return null;
  return (
    <div role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left">
      <p className="text-xs font-medium text-amber-800">{labels.shareManual}</p>
      <input
        type="text"
        readOnly
        value={url}
        aria-label={labels.shareBtn}
        data-testid="share-quiz-url"
        onFocus={(e) => e.currentTarget.select()}
        className="mt-2 w-full rounded-lg border border-amber-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 outline-none focus:border-violet-400"
      />
    </div>
  );
}
