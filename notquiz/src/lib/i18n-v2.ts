import type { LangCode } from "./types";

/** Labels for difficulty, the "Need a Hint?" button, and visual (diagram/figure) PDF reading. */
export interface V2Labels {
  difficultyLabel: string;
  easy: string;
  medium: string;
  hard: string;
  needHint: string;
  readingFigures: string;
  figuresAdded: string;
  figuresUnavailable: string;
  /** Arguments: pages read, total pages in the PDF. */
  pagesLimited: (read: number, total: number) => string;
}

const LABELS: Record<LangCode, V2Labels> = {
  en: {
    difficultyLabel: "Difficulty",
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    needHint: "Need a Hint?",
    readingFigures: "Reading diagrams and figures from PDF…",
    figuresAdded: "Diagrams, charts and figures were read and added to your notes.",
    figuresUnavailable: "Diagrams and figures couldn't be read — only the text was added.",
    pagesLimited: (r, t) => `Only the first ${r} of ${t} pages were read for diagrams and figures.`,
  },
  tr: {
    difficultyLabel: "Zorluk",
    easy: "Kolay",
    medium: "Orta",
    hard: "Zor",
    needHint: "İpucu ister misin?",
    readingFigures: "PDF'teki şema ve grafikler okunuyor…",
    figuresAdded: "Şemalar, grafikler ve şekiller okundu ve notlarına eklendi.",
    figuresUnavailable: "Şema ve şekiller okunamadı — yalnızca metin eklendi.",
    pagesLimited: (r, t) => `Şema ve şekiller için PDF'in yalnızca ilk ${r} / ${t} sayfası okundu.`,
  },
  de: {
    difficultyLabel: "Schwierigkeit",
    easy: "Leicht",
    medium: "Mittel",
    hard: "Schwer",
    needHint: "Brauchst du einen Hinweis?",
    readingFigures: "Diagramme und Abbildungen aus dem PDF werden gelesen…",
    figuresAdded: "Diagramme, Grafiken und Abbildungen wurden gelesen und zu deinen Notizen hinzugefügt.",
    figuresUnavailable: "Diagramme und Abbildungen konnten nicht gelesen werden — nur der Text wurde hinzugefügt.",
    pagesLimited: (r, t) => `Für Diagramme und Abbildungen wurden nur die ersten ${r} von ${t} Seiten gelesen.`,
  },
  fr: {
    difficultyLabel: "Difficulté",
    easy: "Facile",
    medium: "Moyen",
    hard: "Difficile",
    needHint: "Besoin d'un indice ?",
    readingFigures: "Lecture des schémas et figures du PDF…",
    figuresAdded: "Schémas, graphiques et figures lus et ajoutés à tes notes.",
    figuresUnavailable: "Impossible de lire les schémas et figures — seul le texte a été ajouté.",
    pagesLimited: (r, t) => `Seules les ${r} premières pages sur ${t} ont été lues pour les schémas et figures.`,
  },
  es: {
    difficultyLabel: "Dificultad",
    easy: "Fácil",
    medium: "Medio",
    hard: "Difícil",
    needHint: "¿Necesitas una pista?",
    readingFigures: "Leyendo diagramas y figuras del PDF…",
    figuresAdded: "Diagramas, gráficos y figuras leídos y añadidos a tus apuntes.",
    figuresUnavailable: "No se pudieron leer los diagramas y figuras — solo se añadió el texto.",
    pagesLimited: (r, t) => `Solo se leyeron las primeras ${r} de ${t} páginas para diagramas y figuras.`,
  },
  pt: {
    difficultyLabel: "Dificuldade",
    easy: "Fácil",
    medium: "Médio",
    hard: "Difícil",
    needHint: "Precisa de uma dica?",
    readingFigures: "Lendo diagramas e figuras do PDF…",
    figuresAdded: "Diagramas, gráficos e figuras foram lidos e adicionados às suas anotações.",
    figuresUnavailable: "Não foi possível ler os diagramas e figuras — apenas o texto foi adicionado.",
    pagesLimited: (r, t) => `Apenas as primeiras ${r} de ${t} páginas foram lidas para diagramas e figuras.`,
  },
  it: {
    difficultyLabel: "Difficoltà",
    easy: "Facile",
    medium: "Medio",
    hard: "Difficile",
    needHint: "Serve un suggerimento?",
    readingFigures: "Lettura di diagrammi e figure dal PDF…",
    figuresAdded: "Diagrammi, grafici e figure letti e aggiunti ai tuoi appunti.",
    figuresUnavailable: "Impossibile leggere diagrammi e figure — è stato aggiunto solo il testo.",
    pagesLimited: (r, t) => `Per diagrammi e figure sono state lette solo le prime ${r} pagine su ${t}.`,
  },
  nl: {
    difficultyLabel: "Moeilijkheid",
    easy: "Makkelijk",
    medium: "Gemiddeld",
    hard: "Moeilijk",
    needHint: "Hulp nodig?",
    readingFigures: "Diagrammen en figuren uit pdf worden gelezen…",
    figuresAdded: "Diagrammen, grafieken en figuren zijn gelezen en toegevoegd aan je notities.",
    figuresUnavailable: "Diagrammen en figuren konden niet worden gelezen — alleen de tekst is toegevoegd.",
    pagesLimited: (r, t) => `Voor diagrammen en figuren zijn alleen de eerste ${r} van ${t} pagina's gelezen.`,
  },
  ru: {
    difficultyLabel: "Сложность",
    easy: "Легкий",
    medium: "Средний",
    hard: "Сложный",
    needHint: "Нужна подсказка?",
    readingFigures: "Чтение диаграмм и рисунков из PDF…",
    figuresAdded: "Диаграммы, графики и рисунки прочитаны и добавлены в заметки.",
    figuresUnavailable: "Не удалось прочитать диаграммы и рисунки — добавлен только текст.",
    pagesLimited: (r, t) => `Для диаграмм и рисунков прочитаны только первые ${r} из ${t} страниц.`,
  },
  ar: {
    difficultyLabel: "مستوى الصعوبة",
    easy: "سهل",
    medium: "متوسط",
    hard: "صعب",
    needHint: "هل تحتاج تلميحًا؟",
    readingFigures: "جارٍ قراءة المخططات والأشكال من ملف PDF…",
    figuresAdded: "تمت قراءة المخططات والرسوم البيانية والأشكال وإضافتها إلى ملاحظاتك.",
    figuresUnavailable: "تعذّرت قراءة المخططات والأشكال — أُضيف النص فقط.",
    pagesLimited: (r, t) => `تمت قراءة أول ${r} من أصل ${t} صفحات فقط للمخططات والأشكال.`,
  },
  pl: {
    difficultyLabel: "Poziom trudności",
    easy: "Łatwy",
    medium: "Średni",
    hard: "Trudny",
    needHint: "Potrzebujesz podpowiedzi?",
    readingFigures: "Odczytywanie diagramów i rysunków z PDF…",
    figuresAdded: "Diagramy, wykresy i rysunki zostały odczytane i dodane do notatek.",
    figuresUnavailable: "Nie udało się odczytać diagramów i rysunków — dodano tylko tekst.",
    pagesLimited: (r, t) => `Dla diagramów i rysunków odczytano tylko pierwsze ${r} z ${t} stron.`,
  },
  ja: {
    difficultyLabel: "難易度",
    easy: "やさしい",
    medium: "ふつう",
    hard: "むずかしい",
    needHint: "ヒントが必要ですか？",
    readingFigures: "PDFの図表・グラフを読み取り中…",
    figuresAdded: "図表・グラフを読み取り、メモに追加しました。",
    figuresUnavailable: "図表を読み取れませんでした — テキストのみ追加しました。",
    pagesLimited: (r, t) => `図表の読み取りは${t}ページのうち最初の${r}ページのみです。`,
  },
  zh: {
    difficultyLabel: "难度",
    easy: "简单",
    medium: "中等",
    hard: "困难",
    needHint: "需要提示吗？",
    readingFigures: "正在读取 PDF 中的图表…",
    figuresAdded: "图表和插图已读取并添加到笔记中。",
    figuresUnavailable: "无法读取图表和插图 — 仅添加了文字。",
    pagesLimited: (r, t) => `图表仅读取了 ${t} 页中的前 ${r} 页。`,
  },
  ko: {
    difficultyLabel: "난이도",
    easy: "쉬움",
    medium: "보통",
    hard: "어려움",
    needHint: "힌트가 필요하신가요?",
    readingFigures: "PDF의 도표와 그림을 읽는 중…",
    figuresAdded: "도표, 그래프, 그림을 읽어 노트에 추가했습니다.",
    figuresUnavailable: "도표와 그림을 읽지 못했습니다 — 텍스트만 추가했습니다.",
    pagesLimited: (r, t) => `도표와 그림은 ${t}페이지 중 처음 ${r}페이지만 읽었습니다.`,
  },
};

export function getV2Labels(code: LangCode): V2Labels {
  return LABELS[code] ?? LABELS.en;
}
