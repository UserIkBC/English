"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAttempts } from "@/progress/attempts";
import { readingSummary } from "@/progress/summary";
import { SYNCED } from "@/account/AccountSync";
import styles from "./home.module.css";

/** Tarjeta de Linguaskill: aciertos reales en Reading guardados en este dispositivo. */
export function ExamCard() {
  const [s, setS] = useState<{ done: number; accuracy: number | null } | null>(null);

  useEffect(() => {
    const load = () =>
      getAttempts()
        .then((a) => setS(readingSummary(a)))
        .catch(() => setS({ done: 0, accuracy: null }));
    load();
    window.addEventListener(SYNCED, load);
    return () => window.removeEventListener(SYNCED, load);
  }, []);

  const pct = s?.accuracy ?? 0;
  return (
    <Link href="/examen" className={`${styles.card} ${styles.examCard}`}>
      <p className={styles.kicker} style={{ color: "var(--accent-3)" }}>
        Linguaskill · Reading
      </p>
      <p className={styles.bigNumber}>
        {s?.accuracy != null ? `${s.accuracy}%` : "—"} <span>de aciertos</span>
      </p>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${pct}%` }} />
      </div>
      <p className={styles.small}>
        {s && s.done > 0
          ? `${s.done} ${s.done === 1 ? "ejercicio hecho" : "ejercicios hechos"} · objetivo C1 (180)`
          : "Haz tu primer ejercicio · objetivo C1 (180)"}
      </p>
    </Link>
  );
}
