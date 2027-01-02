import type { QuizQuestion } from "./types";

const ENDPOINT = "/api/generate-quiz";
const CLIENT_TIMEOUT_MS = 45_000;

/**
 * Longest notes the AI endpoint accepts (mirrors MAX_NOTES_CHARS in api/generate-quiz.ts).
 * Longer notes get HTTP 413 there and the quiz falls back to the built-in generator,
 * so the setup screen warns about it up front.
 */
export const AI_NOTES_LIMIT = 30_000;

function isQuizQuestion(v: unknown): v is QuizQuestion {
  if (!v || typeof v !== "object") return false;
  const q = v as Record<string, unknown>;
  return (
    typeof q.question === "string" &&
    q.question.length > 0 &&
    Array.isArray(q.options) &&
    q.options.length === 4 &&
    q.options.every((o) => typeof o === "string" && o.length > 0) &&
    typeof q.answerIndex === "number" &&
    Number.isInteger(q.answerIndex) &&
    q.answerIndex >= 0 &&
    q.answerIndex < 4 &&
    typeof q.hint === "string" &&
    typeof q.explanation === "string"
  );
}

/**
 * Asks the server to generate the quiz with an AI provider.
 * The browser never sees or sends an API key — keys live in server env vars.
 * Throws if the endpoint is missing, fails, or returns anything unexpected, so
 * the caller can fall back to the built-in generator.
 */
/** Difficulty levels offered on the setup screen (also sent to the server). */
export type Difficulty = "easy" | "medium" | "hard";

export async function requestQuiz(notes: string, count: number, difficulty: Difficulty = "medium"): Promise<QuizQuestion[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes, count, difficulty }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`${ENDPOINT} responded with HTTP ${res.status}`);
    // Static hosts answer unknown paths with index.html — that is not our API.
    if (!(res.headers.get("content-type") ?? "").includes("application/json")) {
      throw new Error(`${ENDPOINT} did not return JSON (endpoint not deployed?)`);
    }
    const data: unknown = await res.json();
    const list = (data as { questions?: unknown } | null)?.questions;
    if (!Array.isArray(list)) throw new Error(`${ENDPOINT} returned no questions`);
    const questions = list.filter(isQuizQuestion);
    if (questions.length === 0) throw new Error(`${ENDPOINT} returned no valid questions`);
    return questions;
  } finally {
    clearTimeout(timer);
  }
}
