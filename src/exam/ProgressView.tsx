"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { ATTEMPT_RECORDED, getAttempts } from "@/progress/attempts";
import { getMocks, MOCK_RECORDED } from "@/progress/mocks";
import { getWritings, WRITING_CHANGED } from "@/writing/attempts";
import { getSpeakings, SPEAKING_CHANGED } from "@/speaking/attempts";
import { examProgress, type ExamProgress, type Latest, type ScorePoint, type Skill } from "./progress";
import styles from "./progress.module.css";

const SKILLS: { id: Skill; label: string; how: string }[] = [
  { id: "reading", label: "Reading", how: "from your Reading mock exams" },
  { id: "listening", label: "Listening", how: "from your Listening mock exams" },
  { id: "writing", label: "Writing", how: "latest email 25% + latest essay 75%, from AI feedback" },
  { id: "speaking", label: "Speaking", how: "average of your latest recorded answer in each part, from AI feedback" },
];

const date = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Where a score sits between 140 and 210, for the bars. */
const pct = (score: number) => Math.max(2, Math.min(100, ((score - 140) / 70) * 100));

function SkillCard({ label, how, latest, history }: { label: string; how: string; latest: Latest; history: ScorePoint[] }) {
  return (
    <section className={styles.card} aria-label={label}>
      <h3 className={styles.kicker}>{label}</h3>
      {latest ? (
        <p className={styles.big}>
          {latest.score}
          {latest.change !== null && latest.change !== 0 && (
            <span className={latest.change > 0 ? styles.up : styles.down}> {signed(latest.change)}</span>
          )}
        </p>
      ) : (
        <p className={styles.muted}>No score yet</p>
      )}
      <p className={styles.small}>{how}</p>
      {history.length > 0 && (
        <ol className={styles.history} aria-label={`${label} scores`}>
          {history.slice(-8).map((p, i) => (
            <li key={`${p.at}-${i}`}>
              <span className={styles.date}>{date(p.at)}</span>
              <span className={styles.bar} aria-hidden="true">
                <span style={{ width: `${pct(p.score)}%` }} />
              </span>
              <span className={styles.score}>{p.score}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** The progress page's content for already-computed data. */
export function ProgressView({ data }: { data: ExamProgress }) {
  const { overall, latest, history, weakest, untried, types } = data;
  return (
    <>
      <section className={`${styles.card} ${styles.overall}`} aria-label="Estimated level">
        {overall ? (
          <>
            <p className={styles.kicker}>Estimated level · {overall.skills} of 3 skills with a score</p>
            <p className={styles.big}>
              {overall.score} <span className={styles.cefr}>{overall.cefr}</span>
            </p>
            <p className={styles.small}>
              {overall.score >= 200
                ? "C2: above your target."
                : overall.score >= 180
                  ? `C1 reached · ${200 - overall.score} points to C2.`
                  : `${180 - overall.score} points to C1 (180).`}{" "}
              An estimate from this app, not an official Cambridge score.
            </p>
          </>
        ) : (
          <p>Do a mock exam, or get AI feedback on a writing or a recorded Speaking answer, to see your estimated level here.</p>
        )}
      </section>

      <div className={styles.skills}>
        {SKILLS.map((s) => (
          <SkillCard key={s.id} label={s.label} how={s.how} latest={latest[s.id]} history={history[s.id]} />
        ))}
      </div>

      <section className={styles.card} aria-label="Practise this">
        <h3 className={styles.kicker}>Practise this</h3>
        {weakest.length ? (
          <ul className={styles.weak}>
            {weakest.map((t) => (
              <li key={t.id}>
                <Link href={t.href}>
                  {t.name} <span className={styles.muted}>({t.skill === "reading" ? "Reading" : "Listening"})</span>
                </Link>
                <span className={styles.down}>{t.accuracy}%</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No weak task types yet: a type appears here once you have answered at least 5 of its questions with under 80% correct.</p>
        )}
        {untried.length > 0 && (
          <p className={styles.small}>
            Not tried yet:{" "}
            {untried.map((t, i) => (
              <span key={t.id}>
                {i > 0 && ", "}
                <Link href={t.href}>{t.name}</Link>
              </span>
            ))}
            .
          </p>
        )}
      </section>

      <table className={styles.table} aria-label="Accuracy by task type">
        <thead>
          <tr>
            <th scope="col">Task type</th>
            <th scope="col">Skill</th>
            <th scope="col">Questions</th>
            <th scope="col">Correct</th>
          </tr>
        </thead>
        <tbody>
          {types.map((t) => (
            <tr key={t.id}>
              <td>
                <Link href={t.href}>{t.name}</Link>
              </td>
              <td>{t.skill === "reading" ? "Reading" : "Listening"}</td>
              <td>{t.answered}</td>
              <td>{t.accuracy === null ? "—" : `${t.accuracy}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** Loads the saved results and keeps the page current when something new is saved or synced. */
export function ExamProgressPanel() {
  const [data, setData] = useState<ExamProgress | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      void Promise.all([getAttempts(), getMocks(), getWritings(), getSpeakings()]).then(([a, m, w, s]) => {
        if (alive) setData(examProgress(a, m, w, s));
      });
    load();
    const events = [SYNCED, ATTEMPT_RECORDED, MOCK_RECORDED, WRITING_CHANGED, SPEAKING_CHANGED];
    for (const e of events) window.addEventListener(e, load);
    return () => {
      alive = false;
      for (const e of events) window.removeEventListener(e, load);
    };
  }, []);
  if (!data) return <p className={styles.muted}>Loading your results…</p>;
  return <ProgressView data={data} />;
}
