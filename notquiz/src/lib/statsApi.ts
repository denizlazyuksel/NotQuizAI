const ENDPOINT = "/api/stats";
const TIMEOUT_MS = 8_000;

async function call(method: "GET" | "POST"): Promise<number> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, { method, signal: controller.signal });
    if (!res.ok) throw new Error(`${ENDPOINT} responded with HTTP ${res.status}`);
    // Static hosts answer unknown paths with index.html — that is not our API.
    if (!(res.headers.get("content-type") ?? "").includes("application/json")) {
      throw new Error(`${ENDPOINT} did not return JSON (endpoint not deployed?)`);
    }
    const data: unknown = await res.json();
    const count = (data as { count?: unknown } | null)?.count;
    if (typeof count !== "number" || !Number.isFinite(count) || count < 0) {
      throw new Error(`${ENDPOINT} returned no count`);
    }
    return Math.floor(count);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads the global "total quizzes generated" counter. Throws if it is unavailable. */
export function fetchQuizCount(): Promise<number> {
  return call("GET");
}

/** Adds 1 to the global counter and returns the new total. Throws if it is unavailable. */
export function incrementQuizCount(): Promise<number> {
  return call("POST");
}
