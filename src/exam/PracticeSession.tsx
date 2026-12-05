"use client";

import { useCallback, useEffect, useState } from "react";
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
  return nums.length === 1 ? String(nums[0]) : `${nums.slice(0, -1).join(", ")} y ${nums[nums.length - 1]}`;
}

/** Mensaje en línea cuando faltan respuestas antes de comprobar. */
export function missingMessage(type: ExamType, missing: number[]): string {
  if (SINGLE_TYPES.includes(type)) return "Elige una respuesta antes de comprobar.";
  const gap = GAP_TYPES.includes(type);
  let body: string;
  if (missing.length === 1) body = gap ? `el hueco ${missing[0]}` : `la pregunta ${missing[0]}`;
  else if (missing.length === 2)
    body = gap ? `el hueco ${missing[0]} y el ${missing[1]}` : `la pregunta ${missing[0]} y la ${missing[1]}`;
  else body = gap ? `los huecos ${listJoin(missing)}` : `las preguntas ${listJoin(missing)}`;
  return `Responde ${body} antes de comprobar.`;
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

  if (!ready) return <p className={session.muted}>Cargando…</p>;

  return (
    <div>
      {!canSave && <p className={session.notice}>Tu progreso no se guardará en este navegador</p>}

      <div className={session.levels} role="group" aria-label="Nivel">
        <button type="button" className={styles.segBtn} aria-pressed={level === undefined} onClick={() => changeLevel(undefined)}>
          Todos
        </button>
        {LEVELS.map((l) => (
          <button key={l} type="button" className={styles.segBtn} aria-pressed={level === l} onClick={() => changeLevel(l)}>
            {l}
          </button>
        ))}
      </div>

      {!item ? (
        <div className={session.empty}>
          <p>Aún no hay ejercicios de este nivel</p>
          <Button onClick={() => changeLevel(undefined)}>Ver todos los niveles</Button>
        </div>
      ) : (
        <>
          {cycled && (
            <p className={session.notice}>
              Has completado todos los ejercicios de este nivel. Repasamos empezando por los que fallaste.
            </p>
          )}
          <p className={session.meta}>Nivel {item.level}</p>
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
                  {result.correct} de {result.total} correctas
                </p>
                <Button variant="primary" block onClick={next}>
                  Siguiente
                </Button>
              </>
            ) : (
              <Button variant="primary" block onClick={check}>
                Comprobar
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
