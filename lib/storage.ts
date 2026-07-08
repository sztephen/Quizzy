import type { StudySet } from "./parser";

const KEY = "quizzy.sets.v1";

export function getSets(): StudySet[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as StudySet[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSet(id: string): StudySet | null {
  return getSets().find((s) => s.id === id) ?? null;
}

export function saveSet(set: StudySet): void {
  const others = getSets().filter((s) => s.id !== set.id);
  localStorage.setItem(KEY, JSON.stringify([set, ...others]));
}

export function deleteSet(id: string): void {
  localStorage.setItem(KEY, JSON.stringify(getSets().filter((s) => s.id !== id)));
}

export function getBestMatchTime(setId: string): number | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(`quizzy.match.best.${setId}`);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : null;
}

export function saveBestMatchTime(setId: string, seconds: number): void {
  localStorage.setItem(`quizzy.match.best.${setId}`, String(seconds));
}
