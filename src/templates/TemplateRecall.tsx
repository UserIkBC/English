"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Template } from "@/content/schema/templates";
import study from "@/study/study.module.css";
import { getPref, setPref } from "@/vocab/prefs";
import { recallLines, scoreRecall, TEMPLATE_PRACTISED_KEY, TEMPLATE_SCORES_KEY } from "./recall";
import styles from "./templates.module.css";
import { TemplateLine } from "./TemplateView";

type Result = ReturnType<typeof scoreRecall>;

async function saveBest(id: string, score: number) {
  const when = (await getPref<Record<string, number>>(TEMPLATE_PRACTISED_KEY)) ?? {};
  await setPref(TEMPLATE_PRACTISED_KEY, { ...when, [id]: Date.now() });
  const all = (await getPref<Record<string, number>>(TEMPLATE_SCORES_KEY)) ?? {};
  if ((all[id] ?? -1) >= score) return;
  await setPref(TEMPLATE_SCORES_KEY, { ...all, [id]: score });
}

/** The memory exercise: each sentence is hidden and you type it from memory; the slots can be filled with anything. */
export function TemplateRecall({ template }: { template: Template }) {
  const lines = recallLines(template);
  const [i, setI] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [final, setFinal] = useState<number | null>(null);

  const start = () => {
    setI(0);
    setTyped("");
    setResult(null);
    setScores([]);
    setFinal(null);
  };
  const check = () => {
    const r = scoreRecall(lines[i!].text, typed);
    setResult(r);
    setScores((s) => [...s, r.score]);
  };
  const next = () => {
    setI(i! + 1);
    setTyped("");
    setResult(null);
  };
  const finish = () => {
    const total = Math.round(scores.reduce((a, b) => a + b, 0) / lines.length);
    setFinal(total);
    setI(null);
    void saveBest(template.id, total);
  };

  const line = i === null ? null : lines[i];
  const last = i === lines.length - 1;
  return (
    <section className={study.card} aria-label="Memorise">
      <h2 className={study.h2}>Memorise</h2>
      {line === null ? (
        <>
          <p className={study.muted}>
            Each sentence is hidden: type it from memory. What you write in the [slots] doesn&apos;t count, only the fixed wording.
          </p>
          {final !== null && (
            <p className={final >= 80 ? study.ok : study.bad}>
              Your score: {final}%{final >= 80 ? " — you know it!" : " — read it again and have another go."}
            </p>
          )}
          <Button variant="primary" onClick={start}>
            {final === null ? "Start" : "Try again"}
          </Button>
        </>
      ) : (
        <>
          <p className={study.kicker}>
            {line.label} · {i! + 1} of {lines.length}
          </p>
          <p className={styles.hint}>{line.text.split(/\s+/)[0]} …</p>
          <label className={study.field}>
            Type the sentence
            <textarea rows={3} value={typed} disabled={!!result} onChange={(e) => setTyped(e.target.value)} />
          </label>
          {result && (
            <div role="status" className={study.feedback}>
              <p className={result.score >= 80 ? study.ok : study.bad}>{result.score}%</p>
              <TemplateLine text={line.text} />
              {result.words.some((w) => !w.hit) && (
                <p className={study.why}>
                  Missed:{" "}
                  {result.words
                    .filter((w) => !w.hit)
                    .map((w, k) => (
                      <span key={k} className={styles.miss}>
                        {w.word}{" "}
                      </span>
                    ))}
                </p>
              )}
            </div>
          )}
          <div className={study.row}>
            {!result ? (
              <Button variant="primary" onClick={check}>
                Check
              </Button>
            ) : last ? (
              <Button variant="primary" onClick={finish}>
                Finish
              </Button>
            ) : (
              <Button variant="primary" onClick={next}>
                Next
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
