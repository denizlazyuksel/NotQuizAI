import type { LangCode } from "./types";

/** Labels for the "share quiz link" feature. */
export interface ShareLabels {
  shareBtn: string;
  shareCopied: string;
  /** Shown with the link in a text field when the browser refuses clipboard access. */
  shareManual: string;
  /** Shown on the setup screen when a `?q=` link cannot be read. */
  shareInvalid: string;
}

const LABELS: Record<LangCode, ShareLabels> = {
  en: {
    shareBtn: "Share Quiz Link",
    shareCopied: "Link Copied!",
    shareManual: "Couldn't copy automatically — copy the link below.",
    shareInvalid: "This quiz link is invalid or incomplete. Add your notes to make a new quiz.",
  },
  tr: {
    shareBtn: "Quiz Bağlantısını Paylaş",
    shareCopied: "Bağlantı Kopyalandı!",
    shareManual: "Otomatik kopyalanamadı — aşağıdaki bağlantıyı kopyala.",
    shareInvalid: "Bu quiz bağlantısı geçersiz veya eksik. Yeni bir quiz için notlarını ekle.",
  },
  de: {
    shareBtn: "Quiz-Link teilen",
    shareCopied: "Link kopiert!",
    shareManual: "Automatisches Kopieren nicht möglich — kopiere den Link unten.",
    shareInvalid: "Dieser Quiz-Link ist ungültig oder unvollständig. Füge deine Notizen hinzu, um ein neues Quiz zu erstellen.",
  },
  fr: {
    shareBtn: "Partager le lien du quiz",
    shareCopied: "Lien copié !",
    shareManual: "Copie automatique impossible — copie le lien ci-dessous.",
    shareInvalid: "Ce lien de quiz est invalide ou incomplet. Ajoute tes notes pour créer un nouveau quiz.",
  },
  es: {
    shareBtn: "Compartir enlace del cuestionario",
    shareCopied: "¡Enlace copiado!",
    shareManual: "No se pudo copiar automáticamente — copia el enlace de abajo.",
    shareInvalid: "Este enlace de cuestionario no es válido o está incompleto. Añade tus apuntes para crear uno nuevo.",
  },
  pt: {
    shareBtn: "Compartilhar link do quiz",
    shareCopied: "Link copiado!",
    shareManual: "Não foi possível copiar automaticamente — copie o link abaixo.",
    shareInvalid: "Este link de quiz é inválido ou está incompleto. Adicione suas anotações para criar um novo quiz.",
  },
  it: {
    shareBtn: "Condividi link del quiz",
    shareCopied: "Link copiato!",
    shareManual: "Copia automatica non riuscita — copia il link qui sotto.",
    shareInvalid: "Questo link del quiz non è valido o è incompleto. Aggiungi i tuoi appunti per creare un nuovo quiz.",
  },
  nl: {
    shareBtn: "Quizlink delen",
    shareCopied: "Link gekopieerd!",
    shareManual: "Automatisch kopiëren lukte niet — kopieer de link hieronder.",
    shareInvalid: "Deze quizlink is ongeldig of onvolledig. Voeg je notities toe om een nieuwe quiz te maken.",
  },
  ru: {
    shareBtn: "Поделиться ссылкой на квиз",
    shareCopied: "Ссылка скопирована!",
    shareManual: "Не удалось скопировать автоматически — скопируй ссылку ниже.",
    shareInvalid: "Эта ссылка на квиз недействительна или неполная. Добавь заметки, чтобы создать новый квиз.",
  },
  ar: {
    shareBtn: "مشاركة رابط الاختبار",
    shareCopied: "تم نسخ الرابط!",
    shareManual: "تعذّر النسخ تلقائيًا — انسخ الرابط أدناه.",
    shareInvalid: "رابط الاختبار هذا غير صالح أو غير مكتمل. أضف ملاحظاتك لإنشاء اختبار جديد.",
  },
  pl: {
    shareBtn: "Udostępnij link do quizu",
    shareCopied: "Link skopiowany!",
    shareManual: "Nie udało się skopiować automatycznie — skopiuj link poniżej.",
    shareInvalid: "Ten link do quizu jest nieprawidłowy lub niepełny. Dodaj notatki, aby utworzyć nowy quiz.",
  },
  ja: {
    shareBtn: "クイズのリンクを共有",
    shareCopied: "リンクをコピーしました！",
    shareManual: "自動でコピーできませんでした — 下のリンクをコピーしてください。",
    shareInvalid: "このクイズのリンクは無効か不完全です。メモを追加して新しいクイズを作成してください。",
  },
  zh: {
    shareBtn: "分享测验链接",
    shareCopied: "链接已复制！",
    shareManual: "无法自动复制 — 请复制下面的链接。",
    shareInvalid: "此测验链接无效或不完整。请添加笔记以生成新的测验。",
  },
  ko: {
    shareBtn: "퀴즈 링크 공유",
    shareCopied: "링크가 복사되었습니다!",
    shareManual: "자동으로 복사하지 못했습니다 — 아래 링크를 복사하세요.",
    shareInvalid: "이 퀴즈 링크는 유효하지 않거나 불완전합니다. 노트를 추가해 새 퀴즈를 만드세요.",
  },
};

export function getShareLabels(code: LangCode): ShareLabels {
  return LABELS[code] ?? LABELS.en;
}
