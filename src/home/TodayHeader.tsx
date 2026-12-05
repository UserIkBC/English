"use client";

import { useEffect, useState } from "react";
import { getAttempts } from "@/progress/attempts";
import { currentStreak } from "@/progress/summary";
import styles from "./home.module.css";

function greeting(h: number) {
  if (h < 14) return "Buenos días";
  if (h < 21) return "Buenas tardes";
  return "Buenas noches";
}

/** Fecha, saludo según la hora y racha de días seguidos. */
export function TodayHeader({ name }: { name: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    const d = new Date();
    setNow(d);
    getAttempts()
      .then((a) => setStreak(currentStreak(a.map((x) => x.at), d)))
      .catch(() => setStreak(0));
  }, []);

  const date = now ? new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(now) : "";

  return (
    <header className={styles.header}>
      <div className={styles.topline}>
        <span className={styles.date}>{date ? date[0].toUpperCase() + date.slice(1) : " "}</span>
        {streak !== null && (
          <span className={styles.streak}>
            {streak > 0 ? `${streak} ${streak === 1 ? "día" : "días"} seguidos` : "Empieza tu racha hoy"}
          </span>
        )}
      </div>
      <h1 className={styles.hello}>
        {now ? greeting(now.getHours()) : "Hola"}, {name}
      </h1>
    </header>
  );
}
