import { useCallback, useEffect, useMemo, useState } from "react";
import type { LangCode, QuizQuestion } from "./lib/types";
import { detectLanguage, getPack } from "./lib/i18n";
import { requestQuiz } from "./lib/quizApi";
import type { Difficulty } from "./lib/quizApi";
import { fetchQuizCount, incrementQuizCount } from "./lib/statsApi";
import { generateFallbackQuiz } from "./lib/fallback";
import { clearShareParam, readSharedQuiz } from "./lib/share";
import { getShareLabels } from "./lib/i18n-share";
import { SAMPLE_EN, SAMPLE_TR } from "./lib/samples";
import { SetupScreen } from "./components/SetupScreen";
import { QuizScreen } from "./components/QuizScreen";
import { ResultScreen } from "./components/ResultScreen";
import { StatsFooter } from "./components/StatsFooter";

type Screen = "setup" | "loading" | "quiz" | "result";

/** Minimum gap between counter re-reads triggered by returning to the tab. */
const STATS_REFRESH_GAP_MS = 30_000;

export default function App() {
  // A link with ?q=... carries a whole quiz: it is decoded once, before the first render,
  // so the quiz opens straight away with no notes and no API call.
  const [shared] = useState(() => readSharedQuiz(window.location.search));

  const [notes, setNotes] = useState("");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [screen, setScreen] = useState<Screen>(shared.kind === "ok" ? "quiz" : "setup");
  const [quiz, setQuiz] = useState<QuizQuestion[]>(shared.kind === "ok" ? shared.quiz : []);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quizLang, setQuizLang] = useState<LangCode>(shared.kind === "ok" ? shared.lang : "en");
  // True while the page was opened with a ?q= link that could not be read.
  const [linkInvalid, setLinkInvalid] = useState(shared.kind === "invalid");
  // Global "total quizzes generated" from /api/stats; null until (and unless) the server answers.
  const [totalQuizzes, setTotalQuizzes] = useState<number | null>(null);

  // live detection while typing on the setup screen
  const liveLang = useMemo(() => detectLanguage(notes), [notes]);
  const setupLabels = getPack(liveLang).ui;
  const quizLabels = getPack(quizLang).ui;

  // The total only ever grows, so a slightly stale (CDN-cached) read must never move it backwards.
  const applyTotal = useCallback((n: number) => {
    setTotalQuizzes((prev) => (prev === null ? n : Math.max(prev, n)));
  }, []);

  // An unreadable ?q= is dropped from the address bar so a refresh does not repeat the error.
  useEffect(() => {
    if (shared.kind === "invalid") clearShareParam();
  }, [shared]);

  // Load the counter on page load and refresh it when the visitor comes back to the tab.
  useEffect(() => {
    let cancelled = false;
    let lastRead = 0;
    const refresh = () => {
      const now = Date.now();
      if (now - lastRead < STATS_REFRESH_GAP_MS) return;
      lastRead = now;
      fetchQuizCount()
        .then((n) => {
          if (!cancelled) applyTotal(n);
        })
        .catch(() => {
          // Counter backend missing or down: the footer keeps showing a dash.
        });
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applyTotal]);

  const handleGenerate = async () => {
    const lang = detectLanguage(notes);
    const pack = getPack(lang);
    setLinkInvalid(false);
    if (!notes.trim()) {
      setError(pack.ui.errorEmpty);
      return;
    }
    setError(null);
    setNotice(null);
    setScreen("loading");

    const n = Math.min(Math.max(count, 1), 10);
    let questions: QuizQuestion[] = [];
    let usedBuiltIn = false;

    // 1) AI generation through our own server endpoint (keys live on the server).
    try {
      questions = await requestQuiz(notes, n, difficulty);
    } catch (e) {
      console.warn("AI quiz endpoint unavailable, using the built-in generator:", e);
    }

    // 2) Built-in conceptual generator when the endpoint is missing or failed.
    if (questions.length === 0) {
      questions = generateFallbackQuiz(notes, n, lang);
      usedBuiltIn = true;
    }

    if (questions.length === 0) {
      setError(pack.ui.errorTooShort);
      setScreen("setup");
      return;
    }

    // A quiz was generated: add 1 to the global counter (does not block or affect the quiz).
    incrementQuizCount()
      .then(applyTotal)
      .catch(() => {
        // Counter backend missing or down: nothing to update.
      });

    setQuizLang(lang);
    setNotice(usedBuiltIn ? pack.ui.fallbackNotice : null);
    setQuiz(questions);
    setAnswers([]);
    setScreen("quiz");
  };

  const handleFinish = (ans: (number | null)[]) => {
    setAnswers(ans);
    setScreen("result");
  };

  const handleAgain = () => {
    setAnswers([]);
    setScreen("quiz");
  };

  const handleNewNotes = () => {
    clearShareParam(); // leaving a shared quiz: a refresh should show the notes screen, not the quiz again
    setScreen("setup");
    setNotice(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/60 to-indigo-100/70 px-4 py-10">
      {screen === "setup" || screen === "loading" ? (
        <>
          <SetupScreen
            labels={setupLabels}
            lang={liveLang}
            notes={notes}
            setNotes={setNotes}
            count={count}
            setCount={setCount}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            error={error ?? (linkInvalid ? getShareLabels(liveLang).shareInvalid : null)}
            loading={screen === "loading"}
            onGenerate={handleGenerate}
            onSampleTr={() => setNotes(SAMPLE_TR)}
            onSampleEn={() => setNotes(SAMPLE_EN)}
          />
          <StatsFooter label={setupLabels.statsLabel} count={totalQuizzes} locale={liveLang} />
        </>
      ) : null}

      {screen === "quiz" ? (
        <QuizScreen
          labels={quizLabels}
          lang={quizLang}
          quiz={quiz}
          notice={notice}
          onFinish={handleFinish}
          onQuit={handleNewNotes}
        />
      ) : null}

      {screen === "result" ? (
        <ResultScreen
          labels={quizLabels}
          lang={quizLang}
          quiz={quiz}
          answers={answers}
          onAgain={handleAgain}
          onNewNotes={handleNewNotes}
        />
      ) : null}
    </div>
  );
}
