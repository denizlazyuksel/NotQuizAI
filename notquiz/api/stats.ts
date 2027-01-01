/**
 * /api/stats — persistent "total quizzes generated" counter.
 *
 *   GET  /api/stats  -> { "count": number }           (read)
 *   POST /api/stats  -> { "count": number }           (increment by 1, returns the new total)
 *
 * Storage: Upstash Redis over its REST API (plain fetch, no SDK). Works with a
 * free Upstash database or with Vercel KV / the Vercel Upstash integration —
 * either pair of environment variables is accepted:
 *
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *   KV_REST_API_URL        + KV_REST_API_TOKEN
 *
 * Errors: 405 { error: "method_not_allowed" }
 *         503 { error: "stats_not_configured" }   (env vars missing)
 *         502 { error: "stats_unavailable" }      (Redis call failed)
 *
 * Self-contained on purpose (no imports from src/), like generate-quiz.ts.
 */

const COUNTER_KEY = "notquiz:quizzes_generated";
const REDIS_TIMEOUT_MS = 5_000;

type Env = Record<string, string | undefined>;

interface ApiRequest {
  method?: string;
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
  // GET returns a string (or null when the key does not exist yet); INCR returns a number.
  const n = result === null || result === undefined ? 0 : Number(result);
  if (!Number.isFinite(n) || n < 0) throw new Error(`unexpected counter value: ${String(result)}`);
  return Math.floor(n);
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    res.setHeader("Cache-Control", "no-store");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const cfg = redisConfig(process.env);
  if (!cfg) {
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ error: "stats_not_configured" });
    return;
  }

  try {
    if (req.method === "POST") {
      const count = toCount(await redis(cfg, ["INCR", COUNTER_KEY]));
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ count });
      return;
    }
    const count = toCount(await redis(cfg, ["GET", COUNTER_KEY]));
    // Let the CDN answer repeat reads for a few seconds so page views don't burn the free Redis quota.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=30");
    res.status(200).json({ count });
  } catch (err) {
    console.error("[stats]", err instanceof Error ? err.message : err);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "stats_unavailable" });
  }
}
