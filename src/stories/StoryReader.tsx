"use client";

import { useAiScreen } from "@/ai/AiScreenContext";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EXPRESSION_TYPE_LABEL, segmentStory, type Story } from "@/content/schema/story";
import { Button } from "@/components/ui/Button";
import { ChoiceList } from "@/exam/renderers/ChoiceList";
import { Feedback } from "@/exam/renderers/Feedback";
import exam from "@/exam/renderers/exam.module.css";
import { addStoryExpression, bankIdForTerm, storyItemId } from "@/vocab/items";
import { useDeck } from "@/vocab/useDeck";
import { getReadStories, markStoryRead } from "./reads";
import styles from "./story.module.css";

/** Texto de la historia con las expresiones clave subrayadas; al tocarlas aparece su ficha. */
export function StoryReader({ story }: { story: Story }) {
  const segments = useMemo(() => segmentStory(story.paragraphs, story.expressions), [story]);
  const [open, setOpen] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(story.questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const [read, setRead] = useState(false);
  const [progress, setProgress] = useState(0);
  const { deck, ready } = useDeck();
  const inDeck = new Set(deck.map((c) => c.itemId));
  const exprId = (text: string) => bankIdForTerm(text) ?? storyItemId(story.id, text);
  const allAdded = story.expressions.every((x) => inDeck.has(exprId(x.text)));
  const [adding, setAdding] = useState(false);
  useAiScreen(`Reading story "${story.title}" (${story.level})\n${story.paragraphs.join("\n").slice(0, 2500)}`);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = setTimeout(() => setRead(getReadStories().has(story.id)), 0);
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(t);
    };
  }, [story.id]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const e = open !== null ? story.expressions[open] : null;
  const score = story.questions.filter((q, i) => answers[i] === q.answer).length;

  return (
    <div className={styles.reader}>
      <div className={styles.progress} aria-hidden="true">
        <div style={{ width: `${progress * 100}%` }} />
      </div>

      <div className={styles.text}>
        {segments.map((segs, pi) => (
          <p key={pi}>
            {segs.map((s, si) =>
              s.expr === undefined ? (
                <span key={si}>{s.text}</span>
              ) : (
                <button
                  key={si}
                  type="button"
                  className={styles.expr}
                  aria-expanded={open === s.expr}
                  onClick={() => setOpen(s.expr === open ? null : s.expr!)}
                >
                  {s.text}
                </button>
              ),
            )}
          </p>
        ))}
      </div>

      {e && (
        <div role="dialog" aria-label={e.text} className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.cardType}>{EXPRESSION_TYPE_LABEL[e.type]}</span>
            <button type="button" className={styles.close} onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
          <p className={styles.cardTerm}>{e.text}</p>
          <p className={styles.cardEs}>{e.translation}</p>
          <p className={styles.cardDef}>{e.definition}</p>
          <p className={styles.cardEx}>{e.example}</p>
          {ready &&
            (inDeck.has(exprId(e.text)) ? (
              <p className={styles.added}>In your vocabulary ✓</p>
            ) : (
              <Button variant="primary" onClick={() => void addStoryExpression(story, e)}>
                Add to vocabulary
              </Button>
            ))}
        </div>
      )}

      <section className={styles.end} aria-labelledby="exprs">
        <h2 id="exprs" className={styles.h2}>
          Key expressions
        </h2>
        <ul className={styles.exprList}>
          {story.expressions.map((x, i) => (
            <li key={i}>
              <button type="button" className={styles.exprRow} onClick={() => setOpen(i)} aria-label={`See card: ${x.text}`}>
                <span className={styles.exprTerm}>{x.text}</span>
                <span className={styles.exprEs}>{x.translation}</span>
              </button>
            </li>
          ))}
        </ul>
        {ready &&
          (allAdded ? (
            <p className={styles.added}>
              All key expressions are in your vocabulary ✓ <Link href={`/vocab?origin=story:${story.id}`}>See them</Link>
            </p>
          ) : (
            <Button
              disabled={adding}
              onClick={async () => {
                setAdding(true);
                for (const x of story.expressions) await addStoryExpression(story, x);
                setAdding(false);
              }}
            >
              Add all key expressions
            </Button>
          ))}
      </section>

      <section className={styles.end} aria-labelledby="comp">
        <h2 id="comp" className={styles.h2}>
          Comprehension <span className={styles.optional}>(optional)</span>
        </h2>
        {story.questions.map((q, i) => (
          <div key={i} className={exam.question}>
            <p className={exam.prompt}>
              {i + 1}. {q.prompt}
            </p>
            <ChoiceList
              seed={`${story.id}-${i}`}
              label={`Question ${i + 1}`}
              options={q.options}
              value={answers[i]}
              onChange={(v) => !checked && setAnswers(answers.map((a, j) => (j === i ? v : a)))}
              correctIndex={checked ? q.answer : undefined}
            />
            {checked && <Feedback ok={answers[i] === q.answer} correct={q.options[q.answer]} explanation={q.explanation} />}
          </div>
        ))}
        {checked ? (
          <p className={styles.score}>
            {score} of {story.questions.length} correct
          </p>
        ) : (
          <Button onClick={() => setChecked(true)}>Check answers</Button>
        )}
      </section>

      <section className={styles.end} aria-labelledby="refl">
        <h2 id="refl" className={styles.h2}>
          Something to think about
        </h2>
        <p className={styles.reflection}>{story.reflection}</p>
        {read ? (
          <p className={styles.done}>Read ✓</p>
        ) : (
          <Button
            variant="primary"
            onClick={() => {
              markStoryRead(story.id);
              setRead(true);
            }}
          >
            Mark as read
          </Button>
        )}
      </section>
    </div>
  );
}
