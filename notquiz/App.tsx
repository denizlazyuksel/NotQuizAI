import { useCallback, useEffect, useMemo, useState } from "react";
import type { LangCode, QuizQuestion } from "./lib/types";
import { detectLanguage, getPack } from "./lib/i18n";
import { getV2Labels } from "./lib/i18n-v2";
import { requestQuiz } from "./lib/quizApi";
import type { Difficulty } from "./lib/quizApi";
import { fetchStats, recordAnswer, recordQuizGenerated } from "./lib/statsApi";
import type { GlobalStats } from "./lib/statsApi";
import { generateFallbackQuiz } from "./lib/fallback";
import { clearShareParam, readSharedQuiz } from "./lib/share";
import { getShareLabels } from "./lib/i18n-share";
import { combineContent } from "./lib/attachments";
import type { Attachment } from "./lib/attachments";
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
  const [attachments, setAttachments] = useState<Attachment[]>([]);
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
  // All-time global counters from /api/stats; null until (and unless) the server answers.
  const [stats, setStats] = useState<GlobalStats | null>(null);

  // Everything the quiz is generated from: attachments first, then the typed notes.
  const content = useMemo(() => combineContent(attachments, notes), [attachments, notes]);

  // live detection while typing on the setup screen
  const liveLang = useMemo(() => detectLanguage(content), [content]);
  const setupLabels = getPack(liveLang).ui;
  const setupV2 = getV2Labels(liveLang);
  const quizLabels = getPack(quizLang).ui;

  // Counters only ever grow, so a slightly stale (CDN-cached) read must never move them backwards.
  const applyStats = useCallback((s: GlobalStats) => {
    setStats((prev) =>
      prev
        ? {
            quizzes: Math.max(prev.quizzes, s.quizzes),
            questions: Math.max(prev.questions, s.questions),
            correct: Math.max(prev.correct, s.correct),
          }
        : s,
    );
  }, []);

  // An unreadable ?q= is dropped from the address bar so a refresh does not repeat the error.
  useEffect(() => {
    if (shared.kind === "invalid") clearShareParam();
  }, [shared]);

  // Load the counters on page load and refresh them when the visitor comes back to the tab.
  useEffect(() => {
    let cancelled = false;
    let lastRead = 0;
    const refresh = () => {
      const now = Date.now();
      if (now - lastRead < STATS_REFRESH_GAP_MS) return;
      lastRead = now;
      fetchStats()
        .then((s) => {
          if (!cancelled) applyStats(s);
        })
        .catch(() => {
          // Counter backend missing or down: the footer keeps showing dashes.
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
  }, [applyStats]);

  const handleGenerate = async () => {
    const lang = detectLanguage(content);
    const pack = getPack(lang);
    if (!content.trim()) {
      setError(pack.ui.errorEmpty);
      return;
    }
    setError(null);
    setLinkInvalid(false);
    setNotice(null);
    setScreen("loading");

    const n = Math.min(Math.max(count, 1), 10);
    let questions: QuizQuestion[] = [];
    let usedBuiltIn = false;

    // 1) AI generation through our own server endpoint (keys live on the server).
    try {
      questions = await requestQuiz(content, n, difficulty);
    } catch (e) {
      console.warn("AI quiz endpoint unavailable, using the built-in generator:", e);
    }

    // 2) Built-in conceptual generator when the endpoint is missing or failed.
    if (questions.length === 0) {
      questions = generateFallbackQuiz(content, n, lang);
      usedBuiltIn = true;
    }

    if (questions.length === 0) {
      setError(pack.ui.errorTooShort);
      setScreen("setup");
      return;
    }

    // A quiz was generated: count it (does not block or affect the quiz).
    recordQuizGenerated()
      .then(applyStats)
      .catch(() => {
        // Counter backend missing or down: nothing to update.
      });

    setQuizLang(lang);
    setNotice(usedBuiltIn ? pack.ui.fallbackNotice : null);
    setQuiz(questions);
    setAnswers([]);
    setScreen("quiz");
  };

  // Every answered question is counted, and a correct one also counts as correct.
  const handleAnswer = useCallback(
    (isCorrect: boolean) => {
      recordAnswer(isCorrect)
        .then(applyStats)
        .catch(() => {
          // Counter backend missing or down: the quiz continues unaffected.
        });
    },
    [applyStats],
  );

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
            attachments={attachments}
            setAttachments={setAttachments}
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
          <StatsFooter labels={setupV2} stats={stats} locale={liveLang} />
        </>
      ) : null}

      {screen === "quiz" ? (
        <QuizScreen
          labels={quizLabels}
          lang={quizLang}
          quiz={quiz}
          notice={notice}
          onAnswer={handleAnswer}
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
