/**
 * /api/stats — persistent all-time counters (Upstash Redis over its REST API).
 *
 *   GET  /api/stats -> { "quizzes": number, "questions": number, "correct": number }
 *
 *   POST /api/stats   body is optional JSON:
 *     {}                                              -> quizzes + 1      (also the default, for older clients)
 *     { "event": "quiz_generated" }                   -> quizzes + 1
 *     { "event": "question_answered", "isCorrect": b } -> questions + 1, and correct + 1 when isCorrect is true
 *   Responds with the updated { quizzes, questions, correct }.
 *
 * Keys:
 *   notquiz:quizzes_generated   notquiz:questions_answered   notquiz:correct_answers
 *
 * Storage: plain fetch to the Upstash REST API. Either env pair works:
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *   KV_REST_API_URL        + KV_REST_API_TOKEN
 *
 * Errors: 405 method_not_allowed
 *         400 invalid_event | invalid_body
 *         503 stats_not_configured   (env vars missing)
 *         502 stats_unavailable      (Redis call failed; details are not sent to the browser)
 *
 * Self-contained on purpose (no imports from src/), like the other api/ files.
 */

const KEYS = {
  quizzes: "notquiz:quizzes_generated",
  questions: "notquiz:questions_answered",
  correct: "notquiz:correct_answers",
} as const;
const REDIS_TIMEOUT_MS = 5_000;

type Env = Record<string, string | undefined>;

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

interface RedisConfig {
  url: string;
  token: string;
}

export interface Counters {
  quizzes: number;
  questions: number;
  correct: number;
}

export type ParsedEvent =
  | { ok: true; event: "quiz_generated" }
  | { ok: true; event: "question_answered"; isCorrect: boolean }
  | { ok: false; error: "invalid_event" | "invalid_body" };

export function redisConfig(env: Env): RedisConfig | null {
  const url = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || "").trim();
  return url && token ? { url, token } : null;
}

/** Runs one Redis command through the Upstash REST API and returns its `result`. */
async function redis(cfg: RedisConfig, command: string[]): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REDIS_TIMEOUT_MS);
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
    });
    const data = (await res.json().catch(() => null)) as { result?: unknown; error?: unknown } | null;
    if (!res.ok || !data || data.error !== undefined) {
      throw new Error(`Redis ${command[0]} failed: HTTP ${res.status} ${String(data?.error ?? "")}`.trim());
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

function toCount(result: unknown): number {
  // GET/MGET return strings (or null when the key does not exist yet); INCR returns a number.
  const n = result === null || result === undefined ? 0 : Number(result);
  if (!Number.isFinite(n) || n < 0) throw new Error(`unexpected counter value: ${String(result)}`);
  return Math.floor(n);
}

async function readCounters(cfg: RedisConfig): Promise<Counters> {
  const values = await redis(cfg, ["MGET", KEYS.quizzes, KEYS.questions, KEYS.correct]);
  const list = Array.isArray(values) ? values : [];
  return {
    quizzes: toCount(list[0]),
    questions: toCount(list[1]),
    correct: toCount(list[2]),
  };
}

/** Reads the optional POST body. Missing or empty body means the default event. */
export function parseEvent(raw: unknown): ParsedEvent {
  let body: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) body = undefined;
    else {
      try {
        body = JSON.parse(raw);
      } catch {
        return { ok: false, error: "invalid_body" };
      }
    }
  }
  if (body === undefined || body === null) return { ok: true, event: "quiz_generated" };
  if (typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "invalid_body" };

  const { event, isCorrect } = body as Record<string, unknown>;
  if (event === undefined || event === "quiz_generated") return { ok: true, event: "quiz_generated" };
  if (event !== "question_answered") return { ok: false, error: "invalid_event" };
  if (isCorrect !== undefined && typeof isCorrect !== "boolean") return { ok: false, error: "invalid_body" };
  return { ok: true, event: "question_answered", isCorrect: isCorrect === true };
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    res.setHeader("Cache-Control", "no-store");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  res.setHeader("Cache-Control", "no-store");

  const cfg = redisConfig(process.env);
  if (!cfg) {
    res.status(503).json({ error: "stats_not_configured" });
    return;
  }

  try {
    if (req.method === "POST") {
      // Validate before touching the counters, so a bad request never changes them.
      const parsed = parseEvent(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      if (parsed.event === "quiz_generated") {
        await redis(cfg, ["INCR", KEYS.quizzes]);
      } else {
        await redis(cfg, ["INCR", KEYS.questions]);
        if (parsed.isCorrect) await redis(cfg, ["INCR", KEYS.correct]);
      }
      res.status(200).json(await readCounters(cfg));
      return;
    }

    // Let the CDN answer repeat reads for a few seconds so page views don't burn the free Redis quota.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=30");
    res.status(200).json(await readCounters(cfg));
  } catch (err) {
    console.error("[stats]", err instanceof Error ? err.message : err);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "stats_unavailable" });
  }
}
