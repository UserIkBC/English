"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LegalArea, VocabCategory } from "@/content/schema/vocab";
import { Button } from "@/components/ui/Button";
import { ChoiceList } from "@/exam/renderers/ChoiceList";
import { getDb } from "@/progress/db";
import { getDeck, getDue, recordReview, type DeckCard } from "./deck";
import { resolveItems, type VocabItem } from "./items";
import { CATEGORY_LABEL, LEVEL_LABEL } from "./labels";
import { buildQuestion, isCorrectTyped, modesFor, type Question } from "./questions";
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

const MODE_TITLE: Record<Question["mode"], string> = {
  "flip-en": "What does it mean?",
  "flip-es": "How do you say it in English?",
  choice: "Choose the term that matches the definition",
  match: "Match each term with its translation",
  type: "Type the English term",
  gap: "Complete the sentence",
  context: "Which sentence uses the term correctly?",
  distinguish: "Choose the right term for the gap",
};

const minLevel = (a: Level, b: Level) => LEVELS[Math.min(LEVELS.indexOf(a), LEVELS.indexOf(b))];

async function buildSteps(filter: ReviewFilter, choice: LevelChoice, rng: () => number): Promise<Step[]> {
  const db = await getDb();
  const custom = db ? await db.vocabCustom.toArray() : [];
  const deck = await getDeck();
  const items = resolveItems(
    deck.map((c) => c.itemId),
    custom,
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

function Reveal({ step, correct }: { step: Step; correct: boolean | null }) {
  const { item } = step;
  return (
    <div className={styles.reveal}>
      {correct !== null && <strong className={correct ? styles.ok : styles.ko}>{correct ? "Correct" : "Not quite"}</strong>}{" "}
      <strong>{item.term}</strong> — {item.translation}
      {step.question.mode === "context" && step.question.why && <p style={{ margin: "8px 0 0" }}>{step.question.why}</p>}
      {item.examples[0] && step.question.mode !== "context" && (
        <p className={styles.example} style={{ margin: "8px 0 0" }}>
          {item.examples[0]}
        </p>
      )}
    </div>
  );
}

function QuestionView({ step, onAnswer, answered }: { step: Step; onAnswer: (correct: boolean | null) => void; answered: boolean }) {
  const q = step.question;
  const [value, setValue] = useState<number | null>(null);
  const [typed, setTyped] = useState("");

  switch (q.mode) {
    case "flip-en":
    case "flip-es":
      return (
        <>
          <p className={styles.big} data-testid="prompt">
            {q.front}
          </p>
          {!answered && (
            <Button variant="primary" block onClick={() => onAnswer(null)}>
              Show answer
            </Button>
          )}
        </>
      );
    case "choice":
    case "context":
    case "distinguish": {
      const answerIdx = q.answer;
      const prompt = q.mode === "choice" ? q.prompt : q.mode === "distinguish" ? q.sentence : null;
      return (
        <>
          {prompt && (
            <p className={styles.qprompt} data-testid="prompt">
              {prompt}
            </p>
          )}
          <ChoiceList
            seed={`${step.item.id}-${q.mode}`}
            label="Options"
            options={q.options}
            value={value}
            onChange={(i) => {
              if (answered) return;
              setValue(i);
              onAnswer(i === answerIdx);
            }}
            correctIndex={answered ? answerIdx : undefined}
          />
        </>
      );
    }
    case "type":
    case "gap": {
      const prompt = q.mode === "type" ? q.prompt : q.masked;
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!answered && typed.trim()) onAnswer(isCorrectTyped(typed, q.accepted));
          }}
        >
          <p className={styles.qprompt} data-testid="prompt">
            {prompt}
          </p>
          <input
            className={styles.answer}
            aria-label="Your answer"
            value={typed}
            readOnly={answered}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
          />
          {!answered && (
            <Button type="submit" variant="primary" disabled={!typed.trim()}>
              Check
            </Button>
          )}
        </form>
      );
    }
    case "match":
      return <MatchPairs pairs={q.pairs} onDone={(ok) => onAnswer(ok)} />;
  }
}

function MatchPairs({ pairs, onDone }: { pairs: { term: string; translation: string }[]; onDone: (ok: boolean) => void }) {
  const [right] = useState(() => [...pairs].sort((a, b) => a.translation.localeCompare(b.translation)));
  const [picked, setPicked] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);

  function choose(translation: string) {
    if (!picked) return;
    const pair = pairs.find((p) => p.term === picked)!;
    if (pair.translation === translation) {
      const next = new Set(matched).add(picked);
      setMatched(next);
      setPicked(null);
      if (next.size === pairs.length) onDone(mistakes === 0);
    } else {
      setMistakes((m) => m + 1);
      setPicked(null);
    }
  }

  return (
    <div className={styles.pairs}>
      <ul aria-label="Terms">
        {pairs.map((p) => (
          <li key={p.term}>
            <button type="button" aria-pressed={picked === p.term} disabled={matched.has(p.term)} onClick={() => setPicked(p.term)}>
              {p.term}
            </button>
          </li>
        ))}
      </ul>
      <ul aria-label="Translations">
        {right.map((p) => (
          <li key={p.term}>
            <button
              type="button"
              disabled={matched.has(p.term)}
              aria-pressed={false}
              onClick={() => choose(p.translation)}
            >
              {p.translation}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
