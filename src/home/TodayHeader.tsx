"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/account/client";
import { SYNCED } from "@/account/AccountSync";
import { getAttempts } from "@/progress/attempts";
import { currentStreak } from "@/progress/summary";
import styles from "./home.module.css";

function greeting(h: number) {
  if (h < 14) return "Good morning";
  if (h < 21) return "Good afternoon";
  return "Good evening";
}

/** Fecha, saludo según la hora y racha de días seguidos. */
export function TodayHeader() {
  const { data } = authClient.useSession();
  const name = data?.user.name;
  const [now, setNow] = useState<Date | null>(null);
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    const d = new Date();
    setNow(d);
    const load = () =>
      getAttempts()
        .then((a) => setStreak(currentStreak(a.map((x) => x.at), d)))
        .catch(() => setStreak(0));
    load();
    window.addEventListener(SYNCED, load);
    return () => window.removeEventListener(SYNCED, load);
  }, []);

  const date = now ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now) : "";

  return (
    <header className={styles.header}>
      <div className={styles.topline}>
        <span className={styles.date}>{date ? date : " "}</span>
        {streak !== null && (
          <span className={styles.streak}>
            {streak > 0 ? `${streak}-day streak` : "Start your streak today"}
          </span>
        )}
      </div>
      <h1 className={styles.hello}>
        {now ? greeting(now.getHours()) : "Hello"}
        {name ? `, ${name}` : ""}
      </h1>
      <Link href="/account" className={styles.mobileAccount}>
        {name ? "Your account" : "Sign in to save your progress"}
      </Link>
    </header>
  );
}
