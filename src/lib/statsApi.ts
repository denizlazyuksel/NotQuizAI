const ENDPOINT = "/api/stats";
const TIMEOUT_MS = 8_000;

/** All-time global counters from /api/stats. */
export interface GlobalStats {
  quizzes: number;
  questions: number;
  correct: number;
}

function parseStats(data: unknown): GlobalStats {
  const r = data as Record<string, unknown> | null;
  const valid = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (!r || !valid(r.quizzes) || !valid(r.questions) || !valid(r.correct)) {
    throw new Error(`${ENDPOINT} returned no counters`);
  }
  return { quizzes: Math.floor(r.quizzes), questions: Math.floor(r.questions), correct: Math.floor(r.correct) };
}

async function call(method: "GET" | "POST", body?: Record<string, unknown>): Promise<GlobalStats> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method,
      signal: controller.signal,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`${ENDPOINT} responded with HTTP ${res.status}`);
    // Static hosts answer unknown paths with index.html — that is not our API.
    if (!(res.headers.get("content-type") ?? "").includes("application/json")) {
      throw new Error(`${ENDPOINT} did not return JSON (endpoint not deployed?)`);
    }
    return parseStats(await res.json());
  } finally {
    clearTimeout(timer);
  }
}

/** Reads the global counters. Throws if the backend is unavailable. */
export function fetchStats(): Promise<GlobalStats> {
  return call("GET");
}

/** Counts one generated quiz and returns the updated totals. */
export function recordQuizGenerated(): Promise<GlobalStats> {
  return call("POST", { event: "quiz_generated" });
}

/** Counts one answered question (and a correct one when isCorrect) and returns the updated totals. */
export function recordAnswer(isCorrect: boolean): Promise<GlobalStats> {
  return call("POST", { event: "question_answered", isCorrect });
}
