"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getSet, getSets } from "./storage";
import type { StudySet } from "./parser";

/**
 * Loads the study set referenced by the `?id=` search param.
 * With `fallbackToRecent`, a missing `?id=` loads the most recent set instead.
 * Returns `undefined` while loading, `null` if not found.
 */
export function useStudySet(fallbackToRecent = false): StudySet | null | undefined {
  const params = useSearchParams();
  const id = params.get("id");
  const [set, setSet] = useState<StudySet | null | undefined>(undefined);

  useEffect(() => {
    if (id) setSet(getSet(id));
    else setSet(fallbackToRecent ? (getSets()[0] ?? null) : null);
  }, [id, fallbackToRecent]);

  return set;
}
