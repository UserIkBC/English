"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { READING_TYPES, type ReadingType } from "@/content/schema/reading";
import { getAttempts, statsByType } from "@/progress/attempts";
import styles from "./ReadingTypeList.module.css";

type Stats = ReturnType<typeof statsByType>;

/** Tarjetas de los 9 tipos de Reading con nº de ejercicios, avance y % de acierto guardado en el dispositivo. */
export function ReadingTypeList({ counts }: { counts: Record<ReadingType, number> }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    getAttempts()
      .then((a) => setStats(statsByType(a)))
      .catch(() => setStats(null));
  }, []);

  return (
    <ul className={styles.grid}>
      {READING_TYPES.map((t, i) => {
        const s = stats?.[t.id];
        const total = counts[t.id];
        const done = Math.min(s?.items ?? 0, total);
        const sub =
          s && s.accuracy !== null ? `${done} de ${total} hechos · ${s.accuracy}% de acierto` : `${total} ejercicios`;
        return (
          <li key={t.id}>
            <Link href={`/examen/reading/${t.id}`} className={styles.card}>
              <span className={styles.part}>Parte {i + 1}</span>
              <span className={styles.name}>{t.nombre}</span>
              <span className={styles.sub}>{sub}</span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.fill} style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
