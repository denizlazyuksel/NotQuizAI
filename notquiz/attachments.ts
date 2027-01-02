import type { VisualInfo } from "./extractText";

/**
 * A PDF or image the user attached. Its extracted content (text layer plus the
 * diagram/figure descriptions read by the vision model) lives here, NOT in the
 * notes textarea, so the textarea stays free for the user's own notes.
 */
export interface Attachment {
  id: string;
  name: string;
  kind: "pdf" | "image";
  /** The content that is sent with the quiz request. */
  text: string;
  /** Page count of the PDF (undefined for images or when unknown). */
  totalPages?: number;
  visual?: VisualInfo;
}

/**
 * The text the quiz is generated from: every attachment's content first, then
 * whatever the user typed in the notes textarea (typed notes and instructions
 * come last). Empty parts are skipped.
 */
export function combineContent(attachments: Attachment[], typed: string): string {
  const parts = attachments.map((a) => a.text.trim()).filter((t) => t.length > 0);
  const own = typed.trim();
  if (own) parts.push(own);
  return parts.join("\n\n");
}
