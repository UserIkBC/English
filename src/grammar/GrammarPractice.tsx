"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { Button } from "@/components/ui/Button";
import { checkGrammarAnswer, type GrammarExercise, type GrammarLesson } from "@/content/schema/grammar";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { getPref, setPref } from "@/vocab/prefs";
import styles from "@/study/study.module.css";

/** Synced preference: best score (0–100) in each grammar lesson. */
export const GRAMMAR_SCORES_KEY = "grammarScores";

async function readScores(): Promise<Record<string, number>> {
  const v = await getPref<Record<string, number>>(GRAMMAR_SCORES_KEY);
  return v && typeof v === "object" ? v : {};
}

function rightAnswer(e: GrammarExercise): string {
  if (e.kind === "choice") return e.options[e.answer];
  if (e.kind === "rewrite") return `${e.start} ${e.answers[0]}`;
  return e.answers[0];
}

/** The lesson's exercises one by one; the best score is saved to your account. */
export function GrammarPractice({ lesson }: { lesson: GrammarLesson }) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const [over, setOver] = useState(false);
  const e = lesson.exercises[i];
  const last = i + 1 >= lesson.exercises.length;

  const finish = async () => {
    setOver(true);
    const pct = Math.round((right / lesson.exercises.length) * 100);
    const scores = await readScores();
    if ((scores[lesson.id] ?? -1) < pct) await setPref(GRAMMAR_SCORES_KEY, { ...scores, [lesson.id]: pct });
  };
  const restart = () => {
    setI(0);
    setAnswer("");
    setPicked(null);
    setResult(null);
    setRight(0);
    setOver(false);
  };
  const check = () => {
    const ok = e.kind === "choice" ? picked === e.answer : checkGrammarAnswer(answer, e.answers);
    setResult(ok);
    if (ok) setRight((n) => n + 1);
  };
  const ready = e.kind === "choice" ? picked !== null : answer.trim() !== "";

  return (
    <section className={styles.card} aria-label="Practice">
      {over ? (
        <>
          <p className={styles.kicker}>Practice finished</p>
          <p className={styles.sentence}>
            {right} of {lesson.exercises.length} right
          </p>
          <div className={styles.row}>
            <Button variant="primary" onClick={restart}>
              Try again
            </Button>
            <Link href="/grammar">All lessons</Link>
          </div>
        </>
      ) : (
        <>
          <p className={styles.kicker}>
            Exercise {i + 1} of {lesson.exercises.length}
            {e.kind === "rewrite" ? " · Complete the second sentence so that it means the same" : e.kind === "gap" ? " · Fill the gap" : " · Choose"}
          </p>
          <p className={styles.sentence}>{e.prompt}</p>
          {e.kind === "choice" ? (
            <div role="radiogroup" aria-label="Options" className={styles.field}>
              {e.options.map((o, n) => (
                <label key={o}>
                  <input type="radio" name={`ex-${i}`} checked={picked === n} disabled={result !== null} onChange={() => setPicked(n)} /> {o}
                </label>
              ))}
            </div>
          ) : (
            <label className={styles.field}>
              {e.kind === "rewrite" ? <span>{e.start} …</span> : null}
              <span>Your answer</span>
              <input
                aria-label="Your answer"
                value={answer}
                disabled={result !== null}
                autoComplete="off"
                spellCheck={false}
                onChange={(x) => setAnswer(x.target.value)}
                onKeyDown={(x) => {
                  if (x.key === "Enter" && result === null && ready) check();
                }}
              />
            </label>
          )}
          {result !== null && (
            <div role="status" className={styles.feedback}>
              {result ? (
                <p className={styles.ok}>Right.</p>
              ) : (
                <p className={styles.bad}>
                  Not quite. Answer: <strong>{rightAnswer(e)}</strong>
                </p>
              )}
              <p className={styles.why}>{e.explanation}</p>
            </div>
          )}
          <div className={styles.row}>
            {result === null ? (
              <Button variant="primary" disabled={!ready} onClick={check}>
                Check
              </Button>
            ) : last ? (
              <Button variant="primary" onClick={() => void finish()}>
                Finish
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setI(i + 1);
                  setAnswer("");
                  setPicked(null);
                  setResult(null);
                }}
              >
                Next
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export type LessonCard = { id: string; title: string; level: string; count: number };

/** The list of lessons with your best score in each. */
export function GrammarIndex({ lessons }: { lessons: LessonCard[] }) {
  const [scores, setScores] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    const load = () => void readScores().then((s) => alive && setScores(s));
    load();
    window.addEventListener(SYNCED, load);
    window.addEventListener(VOCAB_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(SYNCED, load);
      window.removeEventListener(VOCAB_CHANGED, load);
    };
  }, []);
  return (
    <ul className={styles.grid}>
      {lessons.map((l) => (
        <li key={l.id}>
          <Link href={`/grammar/${l.id}`}>
            <p className={styles.kicker}>
              {l.level} · {l.count} exercises
            </p>
            <h3>{l.title}</h3>
            <p className={styles.muted}>{scores[l.id] === undefined ? "Not done yet" : `Best: ${scores[l.id]}%`}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
