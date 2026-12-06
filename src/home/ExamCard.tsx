"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAttempts } from "@/progress/attempts";
import { latestMock, type MockResult } from "@/progress/mocks";
import { readingSummary } from "@/progress/summary";
import { SYNCED } from "@/account/AccountSync";
import styles from "./home.module.css";

/**
 * Tarjeta de Linguaskill. Con algún simulacro hecho muestra la última nota estimada
 * (barra de 140 a 210, con la marca del C1 en 180); si no, el % de aciertos en Reading.
 */
export function ExamCard() {
  const [s, setS] = useState<{ done: number; accuracy: number | null } | null>(null);
  const [mock, setMock] = useState<MockResult | null>(null);

  useEffect(() => {
    const load = () => {
      getAttempts()
        .then((a) => setS(readingSummary(a)))
        .catch(() => setS({ done: 0, accuracy: null }));
      latestMock()
        .then(setMock)
        .catch(() => setMock(null));
    };
    load();
    window.addEventListener(SYNCED, load);
    return () => window.removeEventListener(SYNCED, load);
  }, []);

  if (mock) {
    const pct = Math.max(0, Math.min(100, ((mock.score - 140) / 70) * 100));
    return (
      <Link href="/examen" className={`${styles.card} ${styles.examCard}`}>
        <p className={styles.kicker} style={{ color: "var(--accent-3)" }}>
          Linguaskill · último simulacro de {mock.kind === "listening" ? "Listening" : "Reading"}
        </p>
        <p className={styles.bigNumber}>
          {mock.score} <span>{mock.cefr} · nota estimada</span>
        </p>
        <div className={styles.track}>
          <div className={styles.fill} style={{ width: `${pct}%` }} />
        </div>
        <p className={styles.small}>
          {mock.score >= 200
            ? "Nivel C2 · por encima del objetivo"
            : mock.score >= 180
              ? `C1 conseguido · ${200 - mock.score} puntos para el C2`
              : `${180 - mock.score} puntos para el C1 (180)`}
          {s?.accuracy != null && ` · ${s.accuracy}% de aciertos al practicar`}
        </p>
      </Link>
    );
  }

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
          ? `${s.done} ${s.done === 1 ? "ejercicio hecho" : "ejercicios hechos"} · haz un simulacro para ver tu nota`
          : "Haz tu primer ejercicio · objetivo C1 (180)"}
      </p>
    </Link>
  );
}
