"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { getAttempts, statsByType } from "@/progress/attempts";
import styles from "./ReadingTypeList.module.css";

type Stats = ReturnType<typeof statsByType>;

/** Tarjetas de los tipos de Reading o Listening con nº de ejercicios, avance y % de acierto guardado en el dispositivo. */
export function ReadingTypeList({ counts, kind = "reading" }: { counts: Record<string, number>; kind?: "reading" | "listening" }) {
  const types = kind === "reading" ? READING_TYPES : LISTENING_TYPES;
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    getAttempts()
      .then((a) => setStats(statsByType(a, types)))
      .catch(() => setStats(null));
  }, [types]);

  return (
    <ul className={styles.grid}>
      {types.map((t, i) => {
        const s = stats?.[t.id];
        const total = counts[t.id];
        const done = Math.min(s?.items ?? 0, total);
        const sub =
          s && s.accuracy !== null ? `${done} de ${total} hechos · ${s.accuracy}% de acierto` : `${total} ejercicios`;
        return (
          <li key={t.id}>
            <Link href={`/examen/${kind}/${t.id}`} className={styles.card}>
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
