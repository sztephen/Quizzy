export interface Flashcard {
  id: string;
  term: string;
  definition: string;
}

export interface StudySet {
  id: string;
  title: string;
  cards: Flashcard[];
  createdAt: number;
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}

/**
 * Candidate term/definition separators, tried in priority order.
 * Tab wins over everything (Quizlet exports use tabs), then explicit
 * multi-char separators, then single chars.
 */
const SEPARATORS = ["\t", " :: ", "::", " — ", " – ", " - ", ": ", ","] as const;

export type SeparatorChoice = "auto" | (typeof SEPARATORS)[number] | (string & {});

export const SEPARATOR_OPTIONS: { label: string; value: SeparatorChoice }[] = [
  { label: "Auto-detect", value: "auto" },
  { label: "Dash ( - )", value: " - " },
  { label: "Tab", value: "\t" },
  { label: "Comma ( , )", value: "," },
  { label: "Colon ( : )", value: ": " },
  { label: "Double colon ( :: )", value: "::" },
];

export function detectSeparator(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;
  for (const sep of SEPARATORS) {
    const hits = lines.filter((l) => l.includes(sep)).length;
    if (hits >= Math.max(1, Math.ceil(lines.length * 0.75))) return sep;
  }
  return null;
}

export interface ParseResult {
  cards: Flashcard[];
  skipped: string[];
  separator: string | null;
}

export function parseCards(text: string, separator: SeparatorChoice = "auto"): ParseResult {
  const sep = separator === "auto" ? detectSeparator(text) : separator;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cards: Flashcard[] = [];
  const skipped: string[] = [];

  for (const line of lines) {
    if (!sep || !line.includes(sep)) {
      skipped.push(line);
      continue;
    }
    const idx = line.indexOf(sep);
    const term = line.slice(0, idx).trim();
    const definition = line.slice(idx + sep.length).trim();
    if (!term || !definition) {
      skipped.push(line);
      continue;
    }
    cards.push({ id: uid(), term, definition });
  }

  return { cards, skipped, separator: sep };
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sample<T>(items: T[], n: number): T[] {
  return shuffle(items).slice(0, n);
}
