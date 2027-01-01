export type LangCode =
  | "en"
  | "tr"
  | "de"
  | "fr"
  | "es"
  | "pt"
  | "it"
  | "nl"
  | "ru"
  | "ar"
  | "pl"
  | "ja"
  | "zh"
  | "ko";

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  hint: string;
  explanation: string;
}

export interface UiLabels {
  appTitle: string;
  appTagline: string;
  notesLabel: string;
  notesPlaceholder: string;
  sampleTr: string;
  sampleEn: string;
  countLabel: string;
  generateBtn: string;
  generatingBtn: string;
  detectedLang: string;
  errorEmpty: string;
  fallbackNotice: string;
  errorTooShort: string;
  statsLabel: string;
  progress: (i: number, n: number) => string;
  questionLabel: string;
  optionsLabel: string;
  hintLabel: string;
  explanationLabel: string;
  showHint: string;
  hideHint: string;
  nextBtn: string;
  resultsBtn: string;
  correctLabel: string;
  incorrectLabel: string;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  scoreLabel: string;
  resultTitle: string;
  resultExcellent: string;
  resultGood: string;
  resultKeep: string;
  againBtn: string;
  newNotesBtn: string;
  backBtn: string;
}

export interface Templates {
  /** Conceptual definition question, e.g. "What is X?" */
  defQ: (term: string) => string;
  defQAlt: (term: string) => string;
  /** "Which statement about {topic} is correct according to the notes?" */
  trueQ: (topic: string) => string;
  /** Cause-and-effect: "Why does {effect} happen?" */
  whyQ: (effect: string) => string;
  /** Cause-and-effect: "What is the result of {cause}?" */
  resultQ: (cause: string) => string;
  /** Table comparison across a numeric column (max). */
  tableMaxQ: (col: string, rowHeader: string) => string;
  /** Table comparison across a numeric column (min). */
  tableMinQ: (col: string, rowHeader: string) => string;
  /** Table lookup: "what is the value of col for row?" */
  tableValQ: (row: string, col: string) => string;
  hintDef: (term: string) => string;
  hintTopic: (topic: string) => string;
  hintTable: () => string;
  hintCause: () => string;
  explDef: (term: string, def: string) => string;
  explText: (text: string) => string;
  explCause: (cause: string, effect: string) => string;
  explTable: (row: string, col: string, val: string) => string;
  /** markers where text BEFORE them is the cause and AFTER is the effect */
  resultMarkers: string[];
  /** markers where text BEFORE them is the effect and AFTER is the cause */
  reasonMarkers: string[];
  /** markers "term <marker> definition" */
  defineMarkers: string[];
  /** optional: produce a negated (wrong) variant of a statement, or null */
  negate?: (s: string) => string | null;
}

export interface LangPack {
  code: LangCode;
  name: string;
  /** distinctive unicode characters for script-based detection */
  script?: RegExp;
  stopwords: string[];
  /** true => stopwords are matched with latin word boundaries, false => substring count */
  latin?: boolean;
  ui: UiLabels;
  t: Templates;
}
