"use client";

import { useCallback, useEffect, useState } from "react";
import { useAiScreen } from "@/ai/AiScreenContext";
import { LEVELS, type Level } from "@/content/schema/reading";
import type { ExamItem, ExamType } from "@/content/schema/exam";
import { getAttempts, recordAttempt, storageAvailable, type Attempt } from "@/progress/attempts";
import { Button } from "@/components/ui/Button";
import { grade, isComplete, partCount, type GradeResult, type ReadingResponse } from "./grade";
import { pickNext } from "./pick";
import { ExamRenderer } from "./renderers/ExamRenderer";
import styles from "./renderers/exam.module.css";
import session from "./PracticeSession.module.css";

const GAP_TYPES: ExamType[] = ["r-gap-mc-5", "r-open-gap-5", "r-missing-para", "r-missing-sentence", "l-sentence"];
const SINGLE_TYPES: ExamType[] = ["r-short-mc", "r-gap-mc-1", "l-mc-1"];

function listJoin(nums: number[]): string {
  return nums.length === 1 ? String(nums[0]) : `${nums.slice(0, -1).join(", ")} and ${nums[nums.length - 1]}`;
}

/** Mensaje en línea cuando faltan respuestas antes de comprobar. */
export function missingMessage(type: ExamType, missing: number[]): string {
  if (SINGLE_TYPES.includes(type)) return "Choose an answer before checking.";
  const gap = GAP_TYPES.includes(type);
  let body: string;
  if (missing.length === 1) body = gap ? `gap ${missing[0]}` : `question ${missing[0]}`;
  else if (missing.length === 2)
    body = gap ? `gaps ${missing[0]} and ${missing[1]}` : `questions ${missing[0]} and ${missing[1]}`;
  else body = gap ? `gaps ${listJoin(missing)}` : `questions ${listJoin(missing)}`;
  return `Answer ${body} before checking.`;
}

export function emptyResponse(item: ExamItem): ReadingResponse {
  if (SINGLE_TYPES.includes(item.type)) return null;
  const n = partCount(item);
  return item.type === "r-open-gap-5" || item.type === "l-sentence" ? Array(n).fill("") : Array(n).fill(null);
}

export function PracticeSession({ type, items }: { type: ExamType; items: ExamItem[] }) {
  const [ready, setReady] = useState(false);
  const [canSave, setCanSave] = useState(true);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [level, setLevel] = useState<Level | undefined>(undefined);
  const [item, setItem] = useState<ExamItem | null>(null);
  const [cycled, setCycled] = useState(false);
  const [response, setResponse] = useState<ReadingResponse>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  useAiScreen(
    item
      ? [`Exam practice — task type ${type}`, `Task: ${JSON.stringify(item).slice(0, 2200)}`, `My answers: ${JSON.stringify(response)}`, ...(result ? [`Checked: ${result.correct}/${result.total} correct`] : [])].join("\n")
      : null,
  );

  const choose = useCallback(
    (lv: Level | undefined, all: Attempt[], excludeId?: string) => {
      const next = pickNext(items, all, { level: lv, excludeId });
      setItem(next.item);
      setCycled(next.cycled);
      setResponse(next.item ? emptyResponse(next.item) : null);
      setResult(null);
      setError(null);
      if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
    },
    [items],
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await storageAvailable();
      const all = ok ? (await getAttempts()).filter((a) => a.type === type) : [];
      if (!alive) return;
      setCanSave(ok);
      setAttempts(all);
      choose(undefined, all);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [type, choose]);

  const changeLevel = (lv: Level | undefined) => {
    setLevel(lv);
    choose(lv, attempts);
  };

  const check = async () => {
    if (!item) return;
    const c = isComplete(item, response);
    if (!c.complete) {
      setError(missingMessage(item.type, c.missing));
      return;
    }
    setError(null);
    const r = grade(item, response);
    setResult(r);
    const a: Omit<Attempt, "id"> = { itemId: item.id, type: item.type, level: item.level, correct: r.correct, total: r.total, at: Date.now() };
    setAttempts((prev) => [...prev, a]);
    if (canSave) await recordAttempt(a);
  };

  const next = () => choose(level, attempts, item?.id);

  if (!ready) return <p className={session.muted}>Loading…</p>;

  return (
    <div>
      {!canSave && <p className={session.notice}>Your progress will not be saved in this browser</p>}

      <div className={session.levels} role="group" aria-label="Level">
        <button type="button" className={styles.segBtn} aria-pressed={level === undefined} onClick={() => changeLevel(undefined)}>
          All
        </button>
        {LEVELS.map((l) => (
          <button key={l} type="button" className={styles.segBtn} aria-pressed={level === l} onClick={() => changeLevel(l)}>
            {l}
          </button>
        ))}
      </div>

      {!item ? (
        <div className={session.empty}>
          <p>There are no exercises at this level yet</p>
          <Button onClick={() => changeLevel(undefined)}>Show all levels</Button>
        </div>
      ) : (
        <>
          {cycled && (
            <p className={session.notice}>
              You have done every exercise at this level. We will go over them again, starting with the ones you got wrong.
            </p>
          )}
          <p className={session.meta}>Level {item.level}</p>
          <ExamRenderer key={item.id} item={item} response={response} onChange={(r) => { setResponse(r); setError(null); }} result={result} />

          <div className={session.actions}>
            {error && (
              <p role="alert" className={session.error}>
                {error}
              </p>
            )}
            {result ? (
              <>
                <p className={session.score}>
                  {result.correct} of {result.total} correct
                </p>
                <Button variant="primary" block onClick={next}>
                  Next
                </Button>
              </>
            ) : (
              <Button variant="primary" block onClick={check}>
                Check
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
