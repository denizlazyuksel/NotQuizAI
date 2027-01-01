import type { LangCode } from "./types";

/** Labels for the file-upload (PDF / photo / .txt) part of the setup screen. */
export interface UploadLabels {
  uploadBtn: string;
  uploadHint: string;
  extractingPdf: string;
  extractingImage: string;
  extractedReview: string;
  errUnsupported: string;
  errTooLarge: (mb: number) => string;
  errPdfNoText: string;
  errReadFailed: string;
  errImageUnavailable: string;
  errImageNoText: string;
  /** `max` is the already-formatted character limit, e.g. "30,000". */
  notesTooLong: (max: string) => string;
}

const LABELS: Record<LangCode, UploadLabels> = {
  en: {
    uploadBtn: "Upload PDF or photo",
    uploadHint: "PDF, photo (JPG, PNG, WebP) or .txt",
    extractingPdf: "Extracting text from PDF…",
    extractingImage: "Extracting text from image…",
    extractedReview: "Text added to your notes — review and fix it before generating.",
    errUnsupported: "Unsupported file. Use a PDF, a photo (JPG, PNG, WebP) or a .txt file.",
    errTooLarge: (mb) => `This file is too large (max ${mb} MB).`,
    errPdfNoText: "This PDF has no selectable text (it looks scanned). Upload photos of the pages instead.",
    errReadFailed: "Couldn't read this file. Try another one.",
    errImageUnavailable: "Reading text from photos isn't available right now. Type or paste your notes instead.",
    errImageNoText: "No readable text was found in this photo. Try a sharper, well-lit shot.",
    notesTooLong: (max) =>
      `Your notes are over ${max} characters, so AI generation will be skipped. Shorten them to get AI-written questions.`,
  },
  tr: {
    uploadBtn: "PDF veya fotoğraf yükle",
    uploadHint: "PDF, fotoğraf (JPG, PNG, WebP) veya .txt",
    extractingPdf: "PDF'ten metin çıkarılıyor…",
    extractingImage: "Görselden metin çıkarılıyor…",
    extractedReview: "Metin notlarına eklendi — oluşturmadan önce gözden geçirip düzelt.",
    errUnsupported: "Desteklenmeyen dosya. PDF, fotoğraf (JPG, PNG, WebP) veya .txt dosyası kullan.",
    errTooLarge: (mb) => `Bu dosya çok büyük (en fazla ${mb} MB).`,
    errPdfNoText: "Bu PDF'te seçilebilir metin yok (taranmış görünüyor). Bunun yerine sayfaların fotoğrafını yükle.",
    errReadFailed: "Bu dosya okunamadı. Başka bir dosya dene.",
    errImageUnavailable: "Fotoğraftan metin okuma şu an kullanılamıyor. Notlarını yazabilir veya yapıştırabilirsin.",
    errImageNoText: "Bu fotoğrafta okunabilir metin bulunamadı. Daha net ve iyi aydınlatılmış bir çekim dene.",
    notesTooLong: (max) =>
      `Notların ${max} karakteri aşıyor, bu yüzden yapay zekâ ile üretim atlanacak. Yapay zekâ soruları için notlarını kısalt.`,
  },
  de: {
    uploadBtn: "PDF oder Foto hochladen",
    uploadHint: "PDF, Foto (JPG, PNG, WebP) oder .txt",
    extractingPdf: "Text wird aus PDF extrahiert…",
    extractingImage: "Text wird aus Bild extrahiert…",
    extractedReview: "Text wurde zu deinen Notizen hinzugefügt — prüfe und korrigiere ihn vor dem Erstellen.",
    errUnsupported: "Nicht unterstützte Datei. Verwende ein PDF, ein Foto (JPG, PNG, WebP) oder eine .txt-Datei.",
    errTooLarge: (mb) => `Diese Datei ist zu groß (max. ${mb} MB).`,
    errPdfNoText: "Dieses PDF enthält keinen auswählbaren Text (es sieht gescannt aus). Lade stattdessen Fotos der Seiten hoch.",
    errReadFailed: "Diese Datei konnte nicht gelesen werden. Versuche eine andere.",
    errImageUnavailable: "Das Lesen von Text aus Fotos ist gerade nicht verfügbar. Tippe deine Notizen ein oder füge sie ein.",
    errImageNoText: "In diesem Foto wurde kein lesbarer Text gefunden. Versuche eine schärfere, gut beleuchtete Aufnahme.",
    notesTooLong: (max) =>
      `Deine Notizen haben mehr als ${max} Zeichen, daher wird die KI-Erstellung übersprungen. Kürze sie, um KI-Fragen zu erhalten.`,
  },
  fr: {
    uploadBtn: "Importer un PDF ou une photo",
    uploadHint: "PDF, photo (JPG, PNG, WebP) ou .txt",
    extractingPdf: "Extraction du texte du PDF…",
    extractingImage: "Extraction du texte de l'image…",
    extractedReview: "Texte ajouté à tes notes — relis-le et corrige-le avant de générer.",
    errUnsupported: "Fichier non pris en charge. Utilise un PDF, une photo (JPG, PNG, WebP) ou un fichier .txt.",
    errTooLarge: (mb) => `Ce fichier est trop volumineux (max ${mb} Mo).`,
    errPdfNoText: "Ce PDF ne contient pas de texte sélectionnable (il semble scanné). Importe plutôt des photos des pages.",
    errReadFailed: "Impossible de lire ce fichier. Essaies-en un autre.",
    errImageUnavailable: "La lecture du texte des photos n'est pas disponible pour le moment. Saisis ou colle plutôt tes notes.",
    errImageNoText: "Aucun texte lisible n'a été trouvé sur cette photo. Essaie une prise plus nette et bien éclairée.",
    notesTooLong: (max) =>
      `Tes notes dépassent ${max} caractères : la génération par IA sera ignorée. Raccourcis-les pour obtenir des questions écrites par l'IA.`,
  },
  es: {
    uploadBtn: "Subir PDF o foto",
    uploadHint: "PDF, foto (JPG, PNG, WebP) o .txt",
    extractingPdf: "Extrayendo texto del PDF…",
    extractingImage: "Extrayendo texto de la imagen…",
    extractedReview: "Texto añadido a tus apuntes — revísalo y corrígelo antes de generar.",
    errUnsupported: "Archivo no compatible. Usa un PDF, una foto (JPG, PNG, WebP) o un archivo .txt.",
    errTooLarge: (mb) => `Este archivo es demasiado grande (máx. ${mb} MB).`,
    errPdfNoText: "Este PDF no tiene texto seleccionable (parece escaneado). Sube fotos de las páginas en su lugar.",
    errReadFailed: "No se pudo leer este archivo. Prueba con otro.",
    errImageUnavailable: "La lectura de texto de fotos no está disponible ahora. Escribe o pega tus apuntes.",
    errImageNoText: "No se encontró texto legible en esta foto. Prueba con una toma más nítida y bien iluminada.",
    notesTooLong: (max) =>
      `Tus apuntes superan los ${max} caracteres, así que se omitirá la generación con IA. Acórtalos para obtener preguntas escritas por IA.`,
  },
  pt: {
    uploadBtn: "Enviar PDF ou foto",
    uploadHint: "PDF, foto (JPG, PNG, WebP) ou .txt",
    extractingPdf: "Extraindo texto do PDF…",
    extractingImage: "Extraindo texto da imagem…",
    extractedReview: "Texto adicionado às suas anotações — revise e corrija antes de gerar.",
    errUnsupported: "Arquivo não suportado. Use um PDF, uma foto (JPG, PNG, WebP) ou um arquivo .txt.",
    errTooLarge: (mb) => `Este arquivo é grande demais (máx. ${mb} MB).`,
    errPdfNoText: "Este PDF não tem texto selecionável (parece digitalizado). Envie fotos das páginas.",
    errReadFailed: "Não foi possível ler este arquivo. Tente outro.",
    errImageUnavailable: "A leitura de texto de fotos não está disponível no momento. Digite ou cole suas anotações.",
    errImageNoText: "Nenhum texto legível foi encontrado nesta foto. Tente uma foto mais nítida e bem iluminada.",
    notesTooLong: (max) =>
      `Suas anotações passam de ${max} caracteres, então a geração por IA será ignorada. Encurte-as para ter perguntas escritas por IA.`,
  },
  it: {
    uploadBtn: "Carica PDF o foto",
    uploadHint: "PDF, foto (JPG, PNG, WebP) o .txt",
    extractingPdf: "Estrazione del testo dal PDF…",
    extractingImage: "Estrazione del testo dall'immagine…",
    extractedReview: "Testo aggiunto ai tuoi appunti — rileggilo e correggilo prima di generare.",
    errUnsupported: "File non supportato. Usa un PDF, una foto (JPG, PNG, WebP) o un file .txt.",
    errTooLarge: (mb) => `Questo file è troppo grande (max ${mb} MB).`,
    errPdfNoText: "Questo PDF non contiene testo selezionabile (sembra scansionato). Carica invece le foto delle pagine.",
    errReadFailed: "Impossibile leggere questo file. Provane un altro.",
    errImageUnavailable: "La lettura del testo dalle foto non è disponibile al momento. Scrivi o incolla i tuoi appunti.",
    errImageNoText: "Nessun testo leggibile trovato in questa foto. Prova con uno scatto più nitido e ben illuminato.",
    notesTooLong: (max) =>
      `I tuoi appunti superano i ${max} caratteri, quindi la generazione con IA verrà saltata. Accorciali per avere domande scritte dall'IA.`,
  },
  nl: {
    uploadBtn: "PDF of foto uploaden",
    uploadHint: "PDF, foto (JPG, PNG, WebP) of .txt",
    extractingPdf: "Tekst uit pdf halen…",
    extractingImage: "Tekst uit afbeelding halen…",
    extractedReview: "Tekst toegevoegd aan je notities — controleer en verbeter die voordat je genereert.",
    errUnsupported: "Niet-ondersteund bestand. Gebruik een pdf, een foto (JPG, PNG, WebP) of een .txt-bestand.",
    errTooLarge: (mb) => `Dit bestand is te groot (max. ${mb} MB).`,
    errPdfNoText: "Deze pdf bevat geen selecteerbare tekst (het lijkt een scan). Upload in plaats daarvan foto's van de pagina's.",
    errReadFailed: "Dit bestand kon niet worden gelezen. Probeer een ander bestand.",
    errImageUnavailable: "Tekst uit foto's lezen is nu niet beschikbaar. Typ of plak je notities.",
    errImageNoText: "Er is geen leesbare tekst gevonden in deze foto. Probeer een scherpere, goed belichte foto.",
    notesTooLong: (max) =>
      `Je notities zijn langer dan ${max} tekens, dus AI-generatie wordt overgeslagen. Kort ze in voor door AI geschreven vragen.`,
  },
  ru: {
    uploadBtn: "Загрузить PDF или фото",
    uploadHint: "PDF, фото (JPG, PNG, WebP) или .txt",
    extractingPdf: "Извлечение текста из PDF…",
    extractingImage: "Извлечение текста из изображения…",
    extractedReview: "Текст добавлен в заметки — проверь и исправь его перед созданием квиза.",
    errUnsupported: "Неподдерживаемый файл. Используй PDF, фото (JPG, PNG, WebP) или файл .txt.",
    errTooLarge: (mb) => `Файл слишком большой (макс. ${mb} МБ).`,
    errPdfNoText: "В этом PDF нет выделяемого текста (похоже, это скан). Загрузи вместо этого фотографии страниц.",
    errReadFailed: "Не удалось прочитать файл. Попробуй другой.",
    errImageUnavailable: "Распознавание текста с фото сейчас недоступно. Введи или вставь заметки вручную.",
    errImageNoText: "На этом фото не найден читаемый текст. Попробуй более чёткий и хорошо освещённый снимок.",
    notesTooLong: (max) =>
      `В заметках больше ${max} символов, поэтому генерация с помощью ИИ будет пропущена. Сократи их, чтобы получить вопросы от ИИ.`,
  },
  ar: {
    uploadBtn: "رفع ملف PDF أو صورة",
    uploadHint: "PDF أو صورة (JPG, PNG, WebP) أو txt",
    extractingPdf: "جارٍ استخراج النص من ملف PDF…",
    extractingImage: "جارٍ استخراج النص من الصورة…",
    extractedReview: "أُضيف النص إلى ملاحظاتك — راجعه وصحّحه قبل إنشاء الاختبار.",
    errUnsupported: "ملف غير مدعوم. استخدم ملف PDF أو صورة (JPG, PNG, WebP) أو ملف txt.",
    errTooLarge: (mb) => `هذا الملف كبير جدًا (الحد الأقصى ${mb} ميغابايت).`,
    errPdfNoText: "لا يحتوي هذا الملف على نص قابل للتحديد (يبدو أنه ممسوح ضوئيًا). ارفع صورًا للصفحات بدلًا من ذلك.",
    errReadFailed: "تعذّرت قراءة هذا الملف. جرّب ملفًا آخر.",
    errImageUnavailable: "قراءة النص من الصور غير متاحة حاليًا. اكتب ملاحظاتك أو ألصقها بدلًا من ذلك.",
    errImageNoText: "لم يُعثر على نص مقروء في هذه الصورة. جرّب صورة أوضح وبإضاءة جيدة.",
    notesTooLong: (max) =>
      `ملاحظاتك تتجاوز ${max} حرف، لذلك سيتم تخطي التوليد بالذكاء الاصطناعي. اختصرها للحصول على أسئلة يكتبها الذكاء الاصطناعي.`,
  },
  pl: {
    uploadBtn: "Prześlij PDF lub zdjęcie",
    uploadHint: "PDF, zdjęcie (JPG, PNG, WebP) lub .txt",
    extractingPdf: "Wyodrębnianie tekstu z PDF…",
    extractingImage: "Wyodrębnianie tekstu z obrazu…",
    extractedReview: "Tekst dodano do notatek — sprawdź go i popraw przed generowaniem.",
    errUnsupported: "Nieobsługiwany plik. Użyj pliku PDF, zdjęcia (JPG, PNG, WebP) lub pliku .txt.",
    errTooLarge: (mb) => `Ten plik jest za duży (maks. ${mb} MB).`,
    errPdfNoText: "Ten PDF nie zawiera zaznaczalnego tekstu (wygląda na skan). Prześlij zamiast tego zdjęcia stron.",
    errReadFailed: "Nie udało się odczytać tego pliku. Spróbuj innego.",
    errImageUnavailable: "Odczytywanie tekstu ze zdjęć jest teraz niedostępne. Wpisz lub wklej notatki.",
    errImageNoText: "Na tym zdjęciu nie znaleziono czytelnego tekstu. Spróbuj ostrzejszego, dobrze oświetlonego ujęcia.",
    notesTooLong: (max) =>
      `Notatki mają ponad ${max} znaków, więc generowanie przez AI zostanie pominięte. Skróć je, aby otrzymać pytania napisane przez AI.`,
  },
  ja: {
    uploadBtn: "PDFまたは写真をアップロード",
    uploadHint: "PDF、写真（JPG・PNG・WebP）、.txt",
    extractingPdf: "PDFからテキストを抽出中…",
    extractingImage: "画像からテキストを抽出中…",
    extractedReview: "テキストをメモに追加しました — 生成前に確認・修正してください。",
    errUnsupported: "対応していないファイルです。PDF、写真（JPG・PNG・WebP）、または .txt ファイルを使用してください。",
    errTooLarge: (mb) => `ファイルが大きすぎます（最大 ${mb} MB）。`,
    errPdfNoText: "このPDFには選択可能なテキストがありません（スキャンされたもののようです）。代わりにページの写真をアップロードしてください。",
    errReadFailed: "このファイルを読み取れませんでした。別のファイルをお試しください。",
    errImageUnavailable: "写真からのテキスト読み取りは現在利用できません。メモを入力または貼り付けてください。",
    errImageNoText: "この写真から読み取れるテキストが見つかりませんでした。より鮮明で明るい写真をお試しください。",
    notesTooLong: (max) =>
      `メモが${max}文字を超えているため、AIによる生成はスキップされます。AIが作る問題にするにはメモを短くしてください。`,
  },
  zh: {
    uploadBtn: "上传 PDF 或照片",
    uploadHint: "PDF、照片（JPG、PNG、WebP）或 .txt",
    extractingPdf: "正在从 PDF 提取文字…",
    extractingImage: "正在从图片提取文字…",
    extractedReview: "文字已添加到笔记 — 生成前请检查并修改。",
    errUnsupported: "不支持的文件。请使用 PDF、照片（JPG、PNG、WebP）或 .txt 文件。",
    errTooLarge: (mb) => `文件太大（最大 ${mb} MB）。`,
    errPdfNoText: "此 PDF 没有可选择的文字（看起来是扫描件）。请改为上传页面的照片。",
    errReadFailed: "无法读取此文件。请换一个文件试试。",
    errImageUnavailable: "目前无法从照片中读取文字。请直接输入或粘贴笔记。",
    errImageNoText: "这张照片中未找到可读文字。请尝试更清晰、光线充足的照片。",
    notesTooLong: (max) => `笔记超过 ${max} 个字符，将跳过 AI 生成。请缩短笔记以获得 AI 编写的题目。`,
  },
  ko: {
    uploadBtn: "PDF 또는 사진 업로드",
    uploadHint: "PDF, 사진(JPG, PNG, WebP) 또는 .txt",
    extractingPdf: "PDF에서 텍스트 추출 중…",
    extractingImage: "이미지에서 텍스트 추출 중…",
    extractedReview: "텍스트를 노트에 추가했습니다 — 생성하기 전에 확인하고 수정하세요.",
    errUnsupported: "지원하지 않는 파일입니다. PDF, 사진(JPG, PNG, WebP) 또는 .txt 파일을 사용하세요.",
    errTooLarge: (mb) => `파일이 너무 큽니다(최대 ${mb}MB).`,
    errPdfNoText: "이 PDF에는 선택할 수 있는 텍스트가 없습니다(스캔본으로 보입니다). 대신 페이지 사진을 업로드하세요.",
    errReadFailed: "이 파일을 읽을 수 없습니다. 다른 파일을 사용해 보세요.",
    errImageUnavailable: "사진에서 텍스트 읽기는 지금 사용할 수 없습니다. 노트를 직접 입력하거나 붙여넣으세요.",
    errImageNoText: "이 사진에서 읽을 수 있는 텍스트를 찾지 못했습니다. 더 선명하고 밝은 사진으로 시도해 보세요.",
    notesTooLong: (max) => `노트가 ${max}자를 넘어 AI 생성은 건너뜁니다. AI가 작성한 문제를 받으려면 노트를 줄이세요.`,
  },
};

export function getUploadLabels(code: LangCode): UploadLabels {
  return LABELS[code] ?? LABELS.en;
}
