import type { LangCode, LangPack, QuizQuestion } from "./types";
import { getPack } from "./i18n";

interface TableData {
  headers: string[];
  rows: string[][];
  rowHeader: string;
}

interface RawFact {
  type: "definition" | "item" | "cause" | "table" | "statement";
  term?: string;
  text: string;
  cause?: string;
  effect?: string;
  table?: TableData;
}

/* ---------------------------------- utils --------------------------------- */

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clean(s: string): string {
  return s
    .replace(/\*\*/g, "")
    .replace(/^[-*•>\d.)\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function firstWords(s: string, n: number): string {
  const w = clean(s).split(/\s+/).filter(Boolean);
  return w.slice(0, n).join(" ");
}

function splitSentences(s: string): string[] {
  const parts = s.match(/[^.!?…]+[.!?…]+["'”’)\]]*\s*|[^.!?…]+$/g);
  return (parts ?? [s]).map((p) => p.trim()).filter((p) => p.length > 1);
}

function parseNum(s: string): number {
  let x = s.replace(/[^\d.,-]/g, "");
  if (!x) return NaN;
  if (x.includes(",") && x.includes(".")) x = x.replace(/,/g, "");
  else x = x.replace(",", ".");
  return parseFloat(x);
}

/** A cell counts as numeric only if it contains digits and no letters (so "CO2" is rejected). */
function isNumericCell(s: string): boolean {
  return /\d/.test(s) && !/[\p{L}]/u.test(s);
}

/**
 * Case-insensitive indexOf that searches the ORIGINAL string (never a lowercased
 * copy) — lowercasing Turkish "İ" expands to 2 code units and would shift indexes.
 */
function indexOfCI(s: string, needle: string): number {
  const re = new RegExp(escapeRegExp(needle), "gi");
  const m = re.exec(s);
  return m ? m.index : -1;
}

function formatNum(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
}

/* ------------------------------ distractor gen ----------------------------- */

function numericShift(s: string, n = 1): string | null {
  let changed = false;
  const out = s.replace(/\d+/g, (m) => {
    changed = true;
    return String(Number(m) + n);
  });
  return changed && out !== s ? out : null;
}

function termSwap(s: string, from: string, to: string): string | null {
  if (!from || !to || from === to) return null;
  const re = new RegExp(escapeRegExp(from), "gi");
  if (!re.test(s)) return null;
  return s.replace(re, to);
}

function truncate(s: string): string | null {
  const parts = s.split(/[,;–—:]/);
  if (parts.length > 1) {
    const p = parts[0].trim();
    if (p.length >= 12 && p.length < s.length * 0.9) return p;
  }
  return null;
}

function reverseWords(s: string): string | null {
  const words = s.split(/\s+/);
  if (words.length >= 4) {
    [words[0], words[words.length - 1]] = [words[words.length - 1], words[0]];
    return words.join(" ");
  }
  return null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Builds up to 3 plausible-but-wrong distractors for a correct answer. */
function makeDistractors(
  correct: string,
  pool: string[],
  pack: LangPack,
  swap?: { from: string; to: string } | null,
): string[] {
  const out: string[] = [];
  const seen = new Set([correct.toLowerCase()]);
  const push = (s: string | null) => {
    if (!s) return;
    const c = s.trim();
    if (c.length >= 2 && !seen.has(c.toLowerCase())) {
      seen.add(c.toLowerCase());
      out.push(c);
    }
  };
  for (const p of shuffle(pool)) {
    if (out.length >= 3) break;
    push(p);
  }
  const mutations: (string | null)[] = [
    numericShift(correct, 1),
    swap ? termSwap(correct, swap.from, swap.to) : null,
    pack.t.negate ? pack.t.negate(correct) : null,
    truncate(correct),
    numericShift(correct, 3),
  ];
  for (const m of mutations) {
    if (out.length >= 3) break;
    push(m);
  }
  return out.slice(0, 3);
}

function makeQuestion(
  question: string,
  correct: string,
  distractors: string[],
  hint: string,
  explanation: string,
): QuizQuestion {
  const options = [correct, ...distractors];
  let seed = 2;
  while (options.length < 4 && seed < 60) {
    const m = numericShift(correct, seed) ?? truncate(correct) ?? reverseWords(correct);
    const cand =
      m && !options.some((o) => o.toLowerCase() === m.toLowerCase()) ? m : `${correct} (${seed})`;
    options.push(cand);
    seed++;
  }
  const shuffled = shuffle(options);
  const answerIndex = Math.max(
    0,
    shuffled.findIndex((o) => o.toLowerCase() === correct.toLowerCase()),
  );
  return { question, options: shuffled, answerIndex, hint, explanation };
}

/* --------------------------------- parsing -------------------------------- */

function parseTable(block: string[]): TableData | null {
  const rows = block
    .map((l) => {
      const cells = l.split("|").map((c) => c.trim());
      if (cells[0] === "") cells.shift();
      if (cells[cells.length - 1] === "") cells.pop();
      return cells;
    })
    .filter((r) => r.length >= 2 && r.some((c) => c.length > 0));
  if (rows.length < 2) return null;
  const isSep = (cells: string[]) => cells.every((c) => /^:?-{2,}:?$/.test(c));
  let headers: string[];
  let start: number;
  if (rows.length >= 2 && isSep(rows[1])) {
    headers = rows[0];
    start = 2;
  } else {
    headers = rows[0];
    start = 1;
  }
  const dataRows = rows.slice(start).filter((r) => r.length >= 2 && r.some(Boolean));
  if (headers.length < 2 || dataRows.length === 0) return null;
  return { headers, rows: dataRows, rowHeader: headers[0] || "row" };
}

function parseSentence(s: string, pack: LangPack): RawFact | null {
  const str = s.trim();
  if (str.length < 8) return null;

  // definition via "term <marker> definition"
  let bestDef: { idx: number; marker: string } | null = null;
  for (const m of pack.t.defineMarkers) {
    const idx = indexOfCI(str, m);
    if (idx > 1 && (!bestDef || idx < bestDef.idx)) bestDef = { idx, marker: m };
  }
  if (bestDef) {
    const term = clean(str.slice(0, bestDef.idx)).replace(/[.!?,;:]+$/, "");
    const body = clean(str.slice(bestDef.idx + bestDef.marker.length));
    if (term.length >= 2 && term.length <= 60 && body.length >= 3 && !/[.!?]/.test(term)) {
      return { type: "definition", term, text: body };
    }
  }

  // cause-effect via the earliest causal marker
  interface Cand {
    idx: number;
    marker: string;
    kind: "result" | "reason";
  }
  const cands: Cand[] = [];
  for (const m of pack.t.resultMarkers) {
    const idx = indexOfCI(str, m);
    if (idx > 3) cands.push({ idx, marker: m, kind: "result" });
  }
  for (const m of pack.t.reasonMarkers) {
    const idx = indexOfCI(str, m);
    if (idx > 3) cands.push({ idx, marker: m, kind: "reason" });
  }
  cands.sort((a, b) => a.idx - b.idx);
  if (cands.length > 0) {
    const c = cands[0];
    const before = clean(str.slice(0, c.idx)).replace(/[,;\s]+$/, "");
    const after = clean(str.slice(c.idx + c.marker.length)).replace(/^[,;\s]+/, "");
    if (before.length >= 3 && after.length >= 3) {
      return c.kind === "result"
        ? { type: "cause", cause: before, effect: after, text: str }
        : { type: "cause", cause: after, effect: before, text: str };
    }
  }

  if (str.length >= 12) return { type: "statement", text: str };
  return null;
}

function addTextFact(facts: RawFact[], text: string, pack: LangPack, kind: "item" | "statement"): void {
  for (const s of splitSentences(text)) {
    const f = parseSentence(s, pack);
    if (f) facts.push(f.type === "statement" ? { ...f, type: kind } : f);
  }
}

function parseNotes(notes: string, pack: LangPack): { facts: RawFact[]; topic: string } {
  const lines = notes.split(/\r?\n/);
  const facts: RawFact[] = [];
  const headings: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const t = lines[i].trim();

    // table block (consecutive lines with 2+ pipes)
    if (t.includes("|") && (t.match(/\|/g) ?? []).length >= 2) {
      const block: string[] = [];
      while (i < lines.length) {
        const l = lines[i].trim();
        if (l.includes("|") && (l.match(/\|/g) ?? []).length >= 2) {
          block.push(l);
          i++;
        } else break;
      }
      const table = parseTable(block);
      if (table) facts.push({ type: "table", text: table.headers.join(" / "), table });
      continue;
    }
    i++;
    if (!t) continue;

    const h = t.match(/^#{1,6}\s+(.+)$/);
    if (h) {
      headings.push(clean(h[1]));
      continue;
    }
    if (t.length < 80 && /:$/.test(t) && !/[.!?]/.test(t)) {
      headings.push(clean(t.replace(/:$/, "")));
      continue;
    }
    // short line without sentence punctuation => treat as a heading, not a fact
    if (t.length < 50 && !/[.!?…]/.test(t)) {
      headings.push(clean(t));
      continue;
    }

    const b = t.match(/^(?:[-*•+>]|\d{1,2}[.)])\s+(.+)$/);
    if (b) {
      addTextFact(facts, b[1], pack, "item");
      continue;
    }

    const d = t.match(/^([^.!?:：|]{2,60}?)\s*[:：]\s*(.+)$/);
    if (d && d[2].trim().length > 3) {
      facts.push({ type: "definition", term: clean(d[1]).replace(/[.!?,;:]+$/, ""), text: d[2].trim() });
      continue;
    }

    const bt = t.match(/^(?:\*\*|__)(.+?)(?:\*\*|__)\s*[:：\-–—]?\s*(.+)$/);
    if (bt && bt[2].trim().length > 3) {
      facts.push({ type: "definition", term: clean(bt[1]), text: bt[2].trim() });
      continue;
    }

    addTextFact(facts, t, pack, "statement");
  }

  const topic =
    headings[0] ??
    facts.find((f) => f.type === "definition")?.term ??
    firstWords(notes, 5);
  return { facts, topic: clean(topic) };
}

/* ------------------------------ question gen ------------------------------ */

function swapPair(defs: { term: string }[], term?: string): { from: string; to: string } | null {
  if (!term) return null;
  const other = defs.find((d) => d.term && d.term.toLowerCase() !== term.toLowerCase());
  return other ? { from: term, to: other.term } : null;
}

/**
 * Fallback (no-API-key) quiz generator.
 * Parses definitions, bullet points, tables and cause-effect sentences from the
 * notes and turns them into genuine conceptual multiple-choice questions —
 * never fill-in-the-blank word deletions. Everything is written in `lang`.
 */
export function generateFallbackQuiz(notes: string, count: number, lang: LangCode): QuizQuestion[] {
  const pack = getPack(lang);
  const { facts, topic } = parseNotes(notes, pack);
  const qs: QuizQuestion[] = [];

  const defs = facts.filter((f) => f.type === "definition") as (RawFact & { term: string })[];
  const items = facts.filter((f) => f.type === "item" || f.type === "statement");
  const causes = facts.filter((f) => f.type === "cause");
  const tables = facts.filter((f) => f.type === "table");

  const stripEnd = (s: string) => s.replace(/[.!?…\s]+$/, "");

  // 1) definition questions
  defs.forEach((f, i) => {
    const q = i % 2 === 0 ? pack.t.defQ(f.term) : pack.t.defQAlt(f.term);
    const pool = defs.filter((d) => d !== f).map((d) => d.text);
    const distractors = makeDistractors(f.text, pool, pack, swapPair(defs, f.term));
    qs.push(
      makeQuestion(q, f.text, distractors, pack.t.hintDef(f.term), pack.t.explDef(f.term, stripEnd(f.text))),
    );
  });

  // 2) bullet / statement questions ("which statement is correct?")
  items.forEach((f) => {
    const pool = [
      ...items.filter((x) => x !== f).map((x) => x.text),
      ...defs.map((d) => d.text),
    ];
    const distractors = makeDistractors(f.text, pool, pack, swapPair(defs, topic));
    qs.push(makeQuestion(pack.t.trueQ(topic), f.text, distractors, pack.t.hintTopic(topic), pack.t.explText(stripEnd(f.text))));
  });

  // 3) cause-and-effect questions
  causes.forEach((f, i) => {
    const why = i % 2 === 0;
    const q = why ? pack.t.whyQ(f.effect!) : pack.t.resultQ(f.cause!);
    const correct = why ? f.cause! : f.effect!;
    const pool = [...items.map((x) => x.text), ...defs.map((d) => d.text)];
    const distractors = makeDistractors(correct, pool, pack, swapPair(defs, topic));
    qs.push(makeQuestion(q, correct, distractors, pack.t.hintCause(), pack.t.explCause(stripEnd(f.cause!), stripEnd(f.effect!))));
  });

  // 4) table questions (comparison over numeric columns, else lookup)
  tables.forEach((t) => {
    const { headers, rows, rowHeader } = t.table!;
    const numericCols: { ci: number; vals: { label: string; v: number }[] }[] = [];
    for (let ci = 1; ci < headers.length; ci++) {
      const vals = rows
        .map((r) => ({ label: r[0] ?? "", v: parseNum(r[ci] ?? ""), raw: r[ci] ?? "" }))
        .filter((x) => !isNaN(x.v) && x.label && isNumericCell(x.raw));
      if (vals.length >= 2) numericCols.push({ ci, vals });
    }
    if (numericCols.length > 0) {
      numericCols.slice(0, 2).forEach((nc, k) => {
        const col = headers[nc.ci];
        const sorted = [...nc.vals].sort((a, b) => (k === 0 ? b.v - a.v : a.v - b.v));
        const best = sorted[0];
        const q = k === 0 ? pack.t.tableMaxQ(col, rowHeader) : pack.t.tableMinQ(col, rowHeader);
        const pool = nc.vals.map((x) => x.label).filter((l) => l !== best.label);
        const distractors = makeDistractors(best.label, pool, pack);
        qs.push(
          makeQuestion(q, best.label, distractors, pack.t.hintTable(), pack.t.explTable(best.label, col, formatNum(best.v))),
        );
      });
    } else if (rows.length > 0 && headers.length >= 2) {
      const ri = Math.floor(Math.random() * rows.length);
      const ci = 1 + Math.floor(Math.random() * (headers.length - 1));
      const row = rows[ri][0] ?? "";
      const col = headers[ci] ?? "";
      const val = rows[ri][ci] ?? "";
      if (row && col && val) {
        const pool = rows.map((r) => r[ci]).filter((v) => v && v !== val);
        const distractors = makeDistractors(val, pool, pack);
        qs.push(makeQuestion(pack.t.tableValQ(row, col), val, distractors, pack.t.hintTable(), pack.t.explTable(row, col, val)));
      }
    }
  });

  shuffle(qs);
  const result = qs.slice(0, count);

  // pad with extra "which statement is correct" questions if notes were short
  const all = [...defs, ...items, ...causes];
  let guard = 0;
  while (result.length < count && all.length > 0 && guard++ < 60) {
    const f = all[result.length % all.length];
    const pool = all.filter((x) => x !== f).map((x) => x.text);
    const distractors = makeDistractors(f.text, pool, pack, swapPair(defs, f.term ?? topic));
    result.push(
      makeQuestion(pack.t.trueQ(topic), f.text, distractors, pack.t.hintTopic(topic), pack.t.explText(stripEnd(f.text))),
    );
  }

  return result.slice(0, count);
}
