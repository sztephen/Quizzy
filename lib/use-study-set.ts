"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getSet } from "./storage";
import type { StudySet } from "./parser";

/**
 * Loads the study set referenced by the `?id=` search param.
 * Returns `undefined` while loading, `null` if not found.
 */
export function useStudySet(): StudySet | null | undefined {
  const params = useSearchParams();
  const id = params.get("id");
  const [set, setSet] = useState<StudySet | null | undefined>(undefined);

  useEffect(() => {
    setSet(id ? getSet(id) : null);
  }, [id]);

  return set;
}
