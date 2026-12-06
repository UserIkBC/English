"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { parsePracticeParams, sanitizeFilters, type PracticeFilters } from "./practice";
import { PracticeSession } from "./PracticeSession";
import { getPref, PRACTICE_FILTERS_KEY } from "./prefs";
import styles from "./vocab.module.css";

/** Practice page: the filters saved in the account, overridden by any given in the URL. */
export function PracticeFromParams() {
  const sp = useSearchParams();
  const [saved, setSaved] = useState<{ value: unknown } | null>(null);

  useEffect(() => {
    let alive = true;
    getPref<unknown>(PRACTICE_FILTERS_KEY)
      .catch(() => undefined)
      .then((value) => alive && setSaved({ value }));
    return () => {
      alive = false;
    };
  }, []);

  if (!saved) return <p className={styles.muted}>Loading…</p>;
  const stored = sanitizeFilters(saved.value);
  const initial: PracticeFilters = sanitizeFilters({ ...stored, ...parsePracticeParams(sp) });
  return <PracticeSession key={sp.toString()} initial={initial} />;
}
