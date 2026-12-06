"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./assistant.module.css";

export type Quiz = { title: string; questions: { prompt: string; options?: string[]; answer: string; explanation: string }[] };

const same = (a: string, b: string) => a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();

function QuizQuestion({ q, n }: { q: Quiz["questions"][number]; n: number }) {
  const [given, setGiven] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  return (
    <li className={styles.quizQ}>
      <p>
        {n}. {q.prompt}
      </p>
      {q.options ? (
        <div className={styles.options}>
          {q.options.map((o) => (
            <button
              key={o}
              type="button"
              className={given === null ? styles.option : same(o, q.answer) ? styles.optionOk : given === o ? styles.optionKo : styles.option}
              disabled={given !== null}
              onClick={() => setGiven(o)}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <form
          className={styles.typed}
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) setGiven(typed.trim());
          }}
        >
          <input aria-label={`Answer ${n}`} value={typed} readOnly={given !== null} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
          {given === null && (
            <Button type="submit" disabled={!typed.trim()}>
              Check
            </Button>
          )}
        </form>
      )}
      {given !== null && (
        <p className={styles.muted}>
          <strong className={same(given, q.answer) ? styles.ok : styles.ko}>{same(given, q.answer) ? "Correct" : `Not quite — ${q.answer}`}</strong>
          {" · "}
          {q.explanation}
        </p>
      )}
    </li>
  );
}

/** A short quiz the assistant shows in the chat. Nothing is saved. */
export function QuizCard({ quiz }: { quiz: Quiz }) {
  return (
    <div className={styles.card}>
      <p className={styles.cardTitle}>{quiz.title}</p>
      <ol className={styles.quiz}>
        {quiz.questions.map((q, i) => (
          <QuizQuestion key={i} q={q} n={i + 1} />
        ))}
      </ol>
    </div>
  );
}
