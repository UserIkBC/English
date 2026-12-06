"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ChoiceList } from "@/exam/renderers/ChoiceList";
import type { VocabItem } from "./items";
import { isCorrectTyped, type Question } from "./questions";
import styles from "./vocab.module.css";

/** What a question view needs: the item and the question built for it. */
export type QuestionStep = { item: VocabItem; question: Question };

export const MODE_TITLE: Record<Question["mode"], string> = {
  "flip-en": "What does it mean?",
  "flip-es": "How do you say it in English?",
  choice: "Choose the term that matches the definition",
  match: "Match each term with its translation",
  type: "Type the English term",
  gap: "Complete the sentence",
  context: "Which sentence uses the term correctly?",
  distinguish: "Choose the right term for the gap",
  particle: "Choose the missing particle",
  form: "Complete with the right form of the word in capitals",
};

export function Reveal({ step, correct }: { step: QuestionStep; correct: boolean | null }) {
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

export function QuestionView({ step, onAnswer, answered }: { step: QuestionStep; onAnswer: (correct: boolean | null) => void; answered: boolean }) {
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
    case "distinguish":
    case "particle": {
      const answerIdx = q.answer;
      const prompt = q.mode === "choice" ? q.prompt : q.mode === "distinguish" ? q.sentence : q.mode === "particle" ? q.masked : null;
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
    case "gap":
    case "form": {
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
