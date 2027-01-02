import type { LangCode, LangPack } from "./types";
import { packsA } from "./i18n-packs-a";
import { packsB } from "./i18n-packs-b";
import { packsC } from "./i18n-packs-c";

// Order matters for tie-breaking: earlier packs win ties.
const ALL: LangPack[] = [...packsA, ...packsB, ...packsC];
const BY_CODE = new Map<LangCode, LangPack>(ALL.map((p) => [p.code, p]));

export function getPack(code: LangCode): LangPack {
  return BY_CODE.get(code) ?? BY_CODE.get("en")!;
}

export const SUPPORTED_LANGS: { code: LangCode; name: string }[] = ALL.map((p) => ({
  code: p.code,
  name: p.name,
}));

export function langName(code: LangCode): string {
  return getPack(code).name;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SCRIPT_BOOST: [RegExp, LangCode, number][] = [
  [/\p{Script=Cyrillic}/u, "ru", 200],
  [/\p{Script=Arabic}/u, "ar", 200],
  [/\p{Script=Hiragana}|\p{Script=Katakana}/u, "ja", 200],
  [/\p{Script=Hangul}/u, "ko", 200],
];

/**
 * Detects the language of the given text.
 * Returns one of the supported LangCodes; defaults to "en".
 */
export function detectLanguage(text: string): LangCode {
  const sample = text.slice(0, 8000);
  if (!sample.trim()) return "en";
  const lower = sample.toLowerCase();
  const scores = new Map<LangCode, number>();
  const add = (c: LangCode, w: number) => scores.set(c, (scores.get(c) ?? 0) + w);

  for (const [re, code, boost] of SCRIPT_BOOST) {
    if (re.test(sample)) add(code, boost);
  }

  for (const p of ALL) {
    if (p.script) {
      const m = sample.match(new RegExp(p.script.source, "gu"));
      if (m) add(p.code, m.length * 5);
    }
    let hits = 0;
    for (const w of p.stopwords) {
      if (p.latin) {
        const re = new RegExp(`\\b${escapeRegExp(w)}\\b`, "gi");
        const m = lower.match(re);
        if (m) hits += Math.min(m.length, 8);
      } else {
        hits += Math.min(lower.split(w).length - 1, 10);
      }
    }
    if (hits > 0) add(p.code, hits * 2);
  }

  let best: LangCode = "en";
  let bestScore = 0;
  for (const p of ALL) {
    const s = scores.get(p.code) ?? 0;
    if (s > bestScore) {
      bestScore = s;
      best = p.code;
    }
  }
  return bestScore > 0 ? best : "en";
}
