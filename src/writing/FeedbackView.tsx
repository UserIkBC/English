"use client";

import { useState } from "react";
import { PhrasesUsed } from "@/vocab/PhrasesUsed";
import { findQuote, type WritingFeedback } from "./feedback";
import styles from "./writing.module.css";

const CRITERIA: { key: keyof WritingFeedback["criteria"]; label: string }[] = [
  { key: "content", label: "Content" },
  { key: "communicativeAchievement", label: "Communicative achievement" },
  { key: "organisation", label: "Organisation" },
  { key: "language", label: "Language" },
];

type Piece = { text: string; error?: number };

/** Splits the text into plain pieces and error pieces; overlapping errors keep the first one. */
function pieces(text: string, errors: WritingFeedback["errors"]): Piece[] {
  const spans = errors
    .map((e, i) => ({ i, at: findQuote(text, e.quote) }))
    .filter((s): s is { i: number; at: { start: number; end: number } } => s.at !== null)
    .sort((a, b) => a.at.start - b.at.start);
  const out: Piece[] = [];
  let pos = 0;
  for (const s of spans) {
    if (s.at.start < pos) continue;
    if (s.at.start > pos) out.push({ text: text.slice(pos, s.at.start) });
    out.push({ text: text.slice(s.at.start, s.at.end), error: s.i });
    pos = s.at.end;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}

/** The AI feedback for one writing: estimate, criteria, the text with its errors, strengths and next steps. */
export function FeedbackView({ text, feedback, part }: { text: string; feedback: WritingFeedback; part?: 1 | 2 }) {
  const [open, setOpen] = useState<number | null>(null);
  const err = open === null ? null : feedback.errors[open];
  return (
    <section className={styles.feedback} aria-label="Feedback">
      <p className={styles.score}>
        {feedback.overall.cefr} · {feedback.overall.scale}
      </p>
      <p className={styles.disclaimer}>AI estimate — not an official Cambridge score.</p>
      <ul className={styles.criteria}>
        {CRITERIA.map((c) => (
          <li key={c.key}>
            <span className={styles.critName}>{c.label}</span>
            <span className={styles.critScore}>{feedback.criteria[c.key].score}/5</span>
            <span className={styles.critComment}>{feedback.criteria[c.key].comment}</span>
          </li>
        ))}
      </ul>
      <h3 className={styles.h3}>Your text</h3>
      <p className={styles.marked}>
        {pieces(text, feedback.errors).map((p, k) =>
          p.error === undefined ? (
            <span key={k}>{p.text}</span>
          ) : (
            <button key={k} type="button" className={styles.mark} aria-expanded={open === p.error} onClick={() => setOpen(open === p.error ? null : p.error!)}>
              {p.text}
            </button>
          ),
        )}
      </p>
      {err && (
        <div className={styles.errorBox} role="status">
          <span className={styles.kind}>{err.kind}</span>
          <s>{err.quote}</s> → <strong>{err.correction}</strong>
          <p>{err.explanation}</p>
        </div>
      )}
      {feedback.errors.length > 0 && <p className={styles.hint}>Tap an underlined part to see the correction.</p>}
      <h3 className={styles.h3}>Strengths</h3>
      <ul className={styles.list}>
        {feedback.strengths.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h3 className={styles.h3}>To reach the next level</h3>
      <ul className={styles.list}>
        {feedback.nextLevel.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {feedback.c2 && (feedback.c2.used.length > 0 || feedback.c2.toTry.length > 0) && (
        <section aria-label="C2 structures">
          <h3 className={styles.h3}>C2 structures</h3>
          {feedback.c2.used.length > 0 && (
            <>
              <p className={styles.hint}>You used:</p>
              <ul className={styles.list}>
                {feedback.c2.used.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
          {feedback.c2.toTry.length > 0 && (
            <>
              <p className={styles.hint}>Try next time:</p>
              <ul className={styles.list}>
                {feedback.c2.toTry.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
      <PhrasesUsed text={text} section={part === 1 ? "email" : part === 2 ? "essay" : undefined} />
    </section>
  );
}
