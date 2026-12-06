"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { READING_TYPES, type Level } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import type { ExamItem, ExamType } from "@/content/schema/exam";
import { getAttempts, recordAttempt } from "@/progress/attempts";
import { recordMock } from "@/progress/mocks";
import { Button } from "@/components/ui/Button";
import { grade, isComplete, type GradeResult, type ReadingResponse } from "./grade";
import { emptyResponse, missingMessage } from "./PracticeSession";
import { MOCKS, START_LEVEL, type MockKind, TYPE_PARTS, cefrFor, estimateScore, formatClock, nextLevel, pickMockItem } from "./mock";
import { ExamRenderer } from "./renderers/ExamRenderer";
import session from "./PracticeSession.module.css";
import styles from "./MockSession.module.css";

type Done = { item: ExamItem; response: ReadingResponse; result: GradeResult };
type Summary = { score: number; cefr: string; correct: number; total: number; skipped: number; tasks: Done[] };

const typeName = (t: ExamType) => [...READING_TYPES, ...LISTENING_TYPES].find((x) => x.id === t)!.nombre;

export function MockSession({ items, kind = "reading", minutes: minutesProp }: { items: ExamItem[]; kind?: MockKind; minutes?: number }) {
  const config = MOCKS[kind];
  const MOCK_SEQUENCE = config.sequence;
  const minutes = minutesProp ?? config.minutes;
  const [phase, setPhase] = useState<"intro" | "running" | "done">("intro");
  const [index, setIndex] = useState(0);
  const [level, setLevel] = useState<Level>(START_LEVEL);
  const [item, setItem] = useState<ExamItem | null>(null);
  const [response, setResponse] = useState<ReadingResponse>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(minutes * 60_000);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  // Estado que el reloj necesita leer sin quedarse con valores viejos.
  const live = useRef({ index: 0, level: START_LEVEL as Level, item: null as ExamItem | null, response: null as ReadingResponse, done: [] as Done[] });
  const seen = useRef<Set<string>>(new Set());
  const used = useRef<Set<string>>(new Set());
  const startedAt = useRef(0);
  const deadline = useRef(0);
  const finished = useRef(false);

  const load = useCallback(
    (i: number, lv: Level) => {
      const next = pickMockItem(items, MOCK_SEQUENCE[i], lv, seen.current, used.current);
      if (next) used.current.add(next.id);
      const r = next ? emptyResponse(next) : null;
      live.current = { ...live.current, index: i, level: lv, item: next, response: r };
      setIndex(i);
      setLevel(lv);
      setItem(next);
      setResponse(r);
      setError(null);
      if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
    },
    [items, MOCK_SEQUENCE],
  );

  const finish = useCallback(async () => {
    if (finished.current) return;
    finished.current = true;
    const { index: i, item: current, response: r, level: lv, done } = live.current;
    const tasks = [...done];
    if (current) {
      const result = grade(current, r);
      tasks.push({ item: current, response: r, result });
      await recordAttempt({ itemId: current.id, type: current.type, level: current.level, correct: result.correct, total: result.total, at: Date.now() });
    }
    const remaining = MOCK_SEQUENCE.slice(current ? i + 1 : i);
    const scored = [
      ...tasks.map((t) => ({ level: t.item.level, correct: t.result.correct, total: t.result.total })),
      ...remaining.map((t) => ({ level: lv, correct: 0, total: TYPE_PARTS[t] })),
    ];
    const score = estimateScore(scored);
    const correct = tasks.reduce((n, t) => n + t.result.correct, 0);
    const total = scored.reduce((n, t) => n + t.total, 0);
    const s: Summary = { score, cefr: cefrFor(score), correct, total, skipped: remaining.length, tasks };
    setSummary(s);
    setPhase("done");
    if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
    await recordMock({ kind, score, cefr: s.cefr, correct, total, durationMs: Date.now() - startedAt.current, at: Date.now() });
  }, [MOCK_SEQUENCE, kind]);

  const start = async () => {
    const attempts = await getAttempts();
    seen.current = new Set(attempts.map((a) => a.itemId));
    used.current = new Set();
    live.current = { index: 0, level: START_LEVEL, item: null, response: null, done: [] };
    finished.current = false;
    startedAt.current = Date.now();
    deadline.current = startedAt.current + minutes * 60_000;
    setLeft(minutes * 60_000);
    setSummary(null);
    setOpen(null);
    load(0, START_LEVEL);
    setPhase("running");
  };

  useEffect(() => {
    if (phase !== "running") return;
    const tick = () => {
      const ms = deadline.current - Date.now();
      setLeft(ms);
      if (ms <= 0) void finish();
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [phase, finish]);

  const next = async () => {
    if (!item) return;
    const c = isComplete(item, response);
    if (!c.complete) {
      setError(missingMessage(item.type, c.missing).replace("antes de comprobar", "antes de seguir"));
      return;
    }
    const result = grade(item, response);
    live.current.done = [...live.current.done, { item, response, result }];
    await recordAttempt({ itemId: item.id, type: item.type, level: item.level, correct: result.correct, total: result.total, at: Date.now() });
    const lv = nextLevel(level, result.correct / result.total);
    if (index + 1 >= MOCK_SEQUENCE.length) {
      live.current = { ...live.current, item: null, index: index + 1, level: lv };
      await finish();
    } else {
      load(index + 1, lv);
    }
  };

  if (phase === "intro") {
    return (
      <div className={styles.intro}>
        <ul className={styles.rules}>
          <li>
            {MOCK_SEQUENCE.length} tareas de los {config.typeCount} tipos, en {minutes} minutos.
          </li>
          {config.maxPlays && <li>Cada audio se puede escuchar dos veces, como en el examen. Usa auriculares si puedes.</li>}
          <li>Es adaptativo: si aciertas, las siguientes tareas son más difíciles (hasta C2); si fallas, más fáciles.</li>
          <li>Como en el examen, no verás si aciertas hasta el final y no puedes volver atrás.</li>
          <li>Al acabar tendrás una nota orientativa en la escala de Cambridge: C1 de 180 a 199, C2 de 200 a 210.</li>
        </ul>
        <Button variant="primary" onClick={start}>
          Empezar simulacro
        </Button>
      </div>
    );
  }

  if (phase === "done" && summary) {
    return (
      <div>
        <section className={styles.result} aria-label="Resultado">
          <p className={styles.kicker}>Nota orientativa</p>
          <p className={styles.score}>
            {summary.score} <span>{summary.cefr}</span>
          </p>
          <div className={styles.scale} aria-hidden="true">
            <div className={styles.marker} style={{ left: `${Math.max(0, Math.min(100, ((summary.score - 140) / 70) * 100))}%` }} />
          </div>
          <p className={styles.scaleLabels} aria-hidden="true">
            <span>B1 140</span>
            <span>B2 160</span>
            <span>C1 180</span>
            <span>C2 200–210</span>
          </p>
          <p className={styles.small}>
            {summary.correct} de {summary.total} respuestas correctas
            {summary.skipped > 0 && ` · ${summary.skipped} ${summary.skipped === 1 ? "tarea sin hacer" : "tareas sin hacer"} por tiempo`}
          </p>
          <p className={styles.small}>
            Es una estimación con nuestros ejercicios, no la nota oficial de Cambridge.
          </p>
        </section>

        <h2 className={styles.h2}>Revisión</h2>
        <ol className={styles.review}>
          {summary.tasks.map((t, i) => (
            <li key={t.item.id}>
              <button type="button" className={styles.reviewRow} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>
                  {i + 1}. {typeName(t.item.type)} · {t.item.level}
                </span>
                <span className={t.result.correct === t.result.total ? styles.ok : styles.ko}>
                  {t.result.correct}/{t.result.total}
                </span>
              </button>
              {open === i && (
                <div className={styles.reviewBody}>
                  <ExamRenderer item={t.item} response={t.response} onChange={() => {}} result={t.result} />
                </div>
              )}
            </li>
          ))}
        </ol>

        <div className={styles.endActions}>
          <Button variant="primary" onClick={start}>
            Hacer otro simulacro
          </Button>
          <Link href="/examen" className={styles.link}>
            Volver a Examen
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.bar}>
        <span>
          Tarea {index + 1} de {MOCK_SEQUENCE.length} · {item ? typeName(item.type) : ""}
        </span>
        <span role="timer" aria-label="Tiempo restante" className={left < 5 * 60_000 ? styles.clockLow : styles.clock}>
          {formatClock(left)}
        </span>
      </div>
      <div className={styles.progress} aria-hidden="true">
        <div style={{ width: `${(index / MOCK_SEQUENCE.length) * 100}%` }} />
      </div>

      {item ? (
        <ExamRenderer
          key={item.id}
          maxPlays={config.maxPlays}
          item={item}
          response={response}
          onChange={(r) => {
            setResponse(r);
            live.current.response = r;
            setError(null);
          }}
          result={null}
        />
      ) : (
        <p className={session.muted}>No quedan ejercicios de este tipo.</p>
      )}

      <div className={session.actions}>
        {error && (
          <p role="alert" className={session.error}>
            {error}
          </p>
        )}
        <Button variant="primary" block onClick={item ? next : () => (index + 1 >= MOCK_SEQUENCE.length ? finish() : load(index + 1, level))}>
          {index + 1 >= MOCK_SEQUENCE.length ? "Terminar" : "Siguiente"}
        </Button>
      </div>
    </div>
  );
}
