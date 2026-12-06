"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LegalArea, VocabCategory } from "@/content/schema/vocab";
import { getDb } from "@/progress/db";
import { getDeck, getDue, recordReview, type DeckCard } from "./deck";
import { getExtraExamples } from "./extraExamples";
import { resolveItems, type VocabItem } from "./items";
import { CATEGORY_LABEL, LEVEL_LABEL } from "./labels";
import { buildQuestion, modesFor, type Question } from "./questions";
import { MODE_TITLE, QuestionView, Reveal } from "./QuestionView";
import { LEVELS, type Level, type Rating } from "./srs";
import styles from "./vocab.module.css";

export type ReviewFilter = { category?: VocabCategory; legalArea?: LegalArea; origin?: string };
type LevelChoice = "auto" | Level;
type Step = { card: DeckCard; item: VocabItem; question: Question };

const RATINGS: { value: Rating; label: string }[] = [
  { value: "again", label: "Again" },
  { value: "hard", label: "Hard" },
  { value: "good", label: "Good" },
  { value: "easy", label: "Easy" },
];


const minLevel = (a: Level, b: Level) => LEVELS[Math.min(LEVELS.indexOf(a), LEVELS.indexOf(b))];

async function buildSteps(filter: ReviewFilter, choice: LevelChoice, rng: () => number): Promise<Step[]> {
  const db = await getDb();
  const custom = db ? await db.vocabCustom.toArray() : [];
  const deck = await getDeck();
  const items = resolveItems(
    deck.map((c) => c.itemId),
    custom,
    await getExtraExamples(),
  );
  const allowed = new Set(
    deck
      .filter((c) => {
        const it = items.get(c.itemId);
        if (!it) return false;
        if (filter.origin && c.origin !== filter.origin) return false;
        if (filter.category && it.category !== filter.category) return false;
        if (filter.legalArea && it.legalArea !== filter.legalArea) return false;
        return true;
      })
      .map((c) => c.itemId),
  );
  const due = await getDue(Date.now(), (id) => allowed.has(id), 20);
  const pool = [...items.values()];
  return due.map((card) => {
    const item = items.get(card.itemId)!;
    const level = minLevel(choice === "auto" ? card.progress.level : choice, item.maxLevel);
    const modes = modesFor(level, item);
    const mode = modes[Math.floor(rng() * modes.length)];
    return { card, item, question: buildQuestion(item, mode, pool, rng) };
  });
}

export function ReviewSession({ filter = {}, rng = Math.random }: { filter?: ReviewFilter; rng?: () => number }) {
  const [choice, setChoice] = useState<LevelChoice>("auto");
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<{ correct: boolean | null; suggested: Rating | null } | null>(null);
  const [stats, setStats] = useState({ reviewed: 0, correct: 0 });
  const { category, legalArea, origin } = filter;
  const saving = useRef(false);
  const loadId = useRef(0);

  const load = useCallback(
    async (c: LevelChoice) => {
      // Only the latest request wins: an earlier "Auto" load must not overwrite a level picked meanwhile.
      const id = ++loadId.current;
      const next = await buildSteps({ category, legalArea, origin }, c, rng);
      if (id !== loadId.current) return;
      setSteps(next);
      setIndex(0);
      setResult(null);
    },
    [category, legalArea, origin, rng],
  );

  useEffect(() => {
    const t = setTimeout(() => void load("auto"), 0);
    return () => clearTimeout(t);
  }, [load]);

  const step = steps?.[index];

  const answer = (correct: boolean | null) =>
    setResult({ correct, suggested: correct === null ? null : correct ? "good" : "again" });

  async function rate(rating: Rating) {
    if (!step || !result || saving.current) return;
    saving.current = true;
    const correct = result.correct ?? rating !== "again";
    await recordReview(step.item.id, rating, step.question.mode, correct, step.item.maxLevel);
    setStats((s) => ({ reviewed: s.reviewed + 1, correct: s.correct + (correct ? 1 : 0) }));
    setResult(null);
    setIndex((i) => i + 1);
    saving.current = false;
  }

  const levelPicker = (
    <div role="radiogroup" aria-label="Level" className={styles.levels}>
      {(["auto", ...LEVELS] as LevelChoice[]).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={choice === l}
          disabled={stats.reviewed > 0}
          onClick={() => {
            setChoice(l);
            void load(l);
          }}
        >
          {l === "auto" ? "Auto" : LEVEL_LABEL[l]}
        </button>
      ))}
    </div>
  );

  if (steps === null) return <p className={styles.muted}>Loading…</p>;

  if (!step) {
    return (
      <div className={styles.session}>
        {stats.reviewed === 0 && levelPicker}
        <div className={styles.summary}>
          <p>{stats.reviewed > 0 ? `${stats.reviewed} reviewed · ${stats.correct} correct` : "Nothing due right now."}</p>
          <div className={styles.actions} style={{ justifyContent: "center" }}>
            <Link href="/vocab" className={styles.linkButton}>
              Back to Vocabulary
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.session}>
      {levelPicker}
      <div className={styles.qcard}>
        <div className={styles.qmeta}>
          <span>
            {CATEGORY_LABEL[step.item.category]} · <span data-testid="mode">{step.question.mode}</span>
          </span>
          <span>
            {index + 1} of {steps.length}
          </span>
        </div>
        <p className={styles.label}>{MODE_TITLE[step.question.mode]}</p>
        <QuestionView key={`${index}-${step.item.id}`} step={step} onAnswer={answer} answered={result !== null} />
        {result && (
          <>
            <Reveal step={step} correct={result.correct} />
            <div className={styles.ratings} role="group" aria-label="How well did you know it?">
              {RATINGS.map((r) => (
                <button key={r.value} type="button" aria-pressed={result.suggested === r.value} onClick={() => void rate(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <p className={styles.muted} style={{ marginTop: 16 }}>
        {stats.reviewed} reviewed · {stats.correct} correct
      </p>
    </div>
  );
}
