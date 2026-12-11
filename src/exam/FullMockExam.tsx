"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { ExamItem } from "@/content/schema/exam";
import { SPEAKING_PARTS, type SpeakingItem } from "@/content/schema/speaking";
import { WRITING_PARTS, type WritingPrompt } from "@/content/schema/writing";
import { ExamPractice } from "@/speaking/SpeakingPart";
import { SpeakingRecorder, type Recorder } from "@/speaking/SpeakingRecorder";
import { getSpeakings } from "@/speaking/attempts";
import { countWords } from "@/writing/feedback";
import { requestFeedback } from "@/writing/grade";
import { getWritings, saveWriting, setWritingResult } from "@/writing/attempts";
import { MAX_WRITING_CHARS, PromptView } from "@/writing/WritingSession";
import { FULL_STAGES, fullMockResult, pickFullMock, type FullMockPool, type FullScores, type FullStage } from "./fullMock";
import { MockSession } from "./MockSession";
import styles from "./fullMock.module.css";

const LABEL: Record<FullStage, string> = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" };
const WRITING_MINUTES = WRITING_PARTS.reduce((n, p) => n + p.minutes, 0);
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Writing in exam conditions: both tasks under one clock, then AI feedback on both. */
export function FullWriting({ email, essay, onDone }: { email: WritingPrompt; essay: WritingPrompt; onDone: (score: number | null) => void }) {
  const [texts, setTexts] = useState({ email: "", essay: "" });
  const [left, setLeft] = useState(WRITING_MINUTES * 60_000);
  const [state, setState] = useState<"writing" | "grading" | "failed">("writing");
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(0);
  const sent = useRef(false);
  const live = useRef(texts);
  useEffect(() => {
    live.current = texts;
  }, [texts]);
  useEffect(() => {
    started.current = Date.now();
  }, []);

  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setState("grading");
    const durationMs = Date.now() - started.current;
    const tasks = [
      { prompt: email, text: live.current.email },
      { prompt: essay, text: live.current.essay },
    ];
    const results = await Promise.all(
      tasks.map(async ({ prompt, text }) => {
        if (!text.trim()) return null;
        const uid = await saveWriting({ part: prompt.part, promptId: prompt.id, text, words: countWords(text), durationMs, result: null, at: Date.now() });
        const r = await requestFeedback(prompt.id, text);
        if (!r.ok) {
          setMessage(r.message);
          return undefined;
        }
        await setWritingResult(uid, r.feedback);
        return r.feedback.overall.scale;
      }),
    );
    if (results.includes(undefined)) {
      setState("failed");
      return;
    }
    // An empty task scores as the bottom of the scale, as an unanswered task would in the exam.
    const [e, s] = results.map((r) => (r === null ? 82 : (r as number)));
    onDone(Math.round(e * WRITING_PARTS[0].weight + s * WRITING_PARTS[1].weight));
  }, [email, essay, onDone]);

  useEffect(() => {
    if (state !== "writing") return;
    const t = setInterval(() => {
      const ms = WRITING_MINUTES * 60_000 - (Date.now() - started.current);
      setLeft(ms);
      if (ms <= 0) void submit();
    }, 1000);
    return () => clearInterval(t);
  }, [state, submit]);

  if (state === "grading") return <p className={styles.muted}>Marking your email and essay… (this can take up to a minute)</p>;
  if (state === "failed") {
    return (
      <div>
        <p role="alert" className={styles.warn}>
          {message ?? "Couldn't get feedback."} Your texts are saved in Writing → Your writings, where you can ask for feedback again.
        </p>
        <Button variant="primary" onClick={() => onDone(null)}>
          Continue without a Writing score
        </Button>
      </div>
    );
  }
  return (
    <div>
      <p className={styles.timer} aria-live="off">
        Time left: <strong>{clock(left)}</strong> · {WRITING_MINUTES} minutes for both tasks (about 15 for the email and 40 for the essay)
      </p>
      {(
        [
          ["email", email, "Your email"],
          ["essay", essay, "Your essay"],
        ] as const
      ).map(([key, prompt, label]) => (
        <section key={key} className={styles.task} aria-label={WRITING_PARTS[prompt.part - 1].label}>
          <h2 className={styles.h2}>{WRITING_PARTS[prompt.part - 1].label}</h2>
          <PromptView prompt={prompt} />
          <textarea
            className={styles.text}
            aria-label={label}
            value={texts[key]}
            maxLength={MAX_WRITING_CHARS}
            spellCheck={false}
            onChange={(e) => setTexts((t) => ({ ...t, [key]: e.target.value }))}
          />
          <p className={styles.muted}>
            {countWords(texts[key])} words · at least {WRITING_PARTS[prompt.part - 1].minWords}
          </p>
        </section>
      ))}
      <Button variant="primary" onClick={() => void submit()}>
        Finish Writing
      </Button>
    </div>
  );
}

/** Speaking in exam conditions: one task per marked part, recorded and marked one after another. */
export function FullSpeaking({
  items,
  onDone,
  createRecorder,
  convert,
}: {
  items: SpeakingItem[];
  onDone: (score: number | null) => void;
  createRecorder?: () => Recorder;
  convert?: (b: Blob) => Promise<Blob>;
}) {
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<(number | null)[]>([]);
  const [graded, setGraded] = useState(false);
  const item = items[index];
  const part = SPEAKING_PARTS.find((p) => p.id === item.part)!;
  const next = (score: number | null) => {
    const all = [...scores, score];
    setScores(all);
    setGraded(false);
    if (index + 1 < items.length) setIndex(index + 1);
    else {
      const got = all.filter((s): s is number => s !== null);
      onDone(got.length ? Math.round(got.reduce((a, b) => a + b, 0) / got.length) : null);
    }
  };
  const last = useRef<number | null>(null);
  return (
    <section className={styles.task} aria-label={part.label}>
      <p className={styles.muted}>
        Task {index + 1} of {items.length}
      </p>
      <h2 className={styles.h2}>{part.label}</h2>
      <p>{part.what}</p>
      <ExamPractice key={item.id} item={item} />
      <SpeakingRecorder
        key={`rec-${item.id}`}
        item={item}
        createRecorder={createRecorder}
        convert={convert}
        onGraded={(a) => {
          last.current = a.result.overall.scale;
          setGraded(true);
        }}
      />
      <div className={styles.row}>
        {graded ? (
          <Button variant="primary" onClick={() => next(last.current)}>
            {index + 1 < items.length ? "Next Speaking task" : "See your results"}
          </Button>
        ) : (
          <Button onClick={() => next(null)}>Skip this task</Button>
        )}
      </div>
    </section>
  );
}

/** The whole exam in one sitting: Reading, Listening, Writing and Speaking, then an overall estimate. */
export function FullMock({
  reading,
  listening,
  pool,
  createRecorder,
  stages = FULL_STAGES,
}: {
  /** Which parts to sit, in order (all four by default). */
  stages?: readonly FullStage[];
  reading: ExamItem[];
  listening: ExamItem[];
  pool: FullMockPool;
  createRecorder?: () => Recorder;
}) {
  const [stage, setStage] = useState<FullStage | "intro" | "results">("intro");
  const [scores, setScores] = useState<FullScores>({ reading: null, listening: null, writing: null, speaking: null });
  const [ready, setReady] = useState<FullStage | null>(null);
  const [tasks, setTasks] = useState<ReturnType<typeof pickFullMock> | null>(null);

  const begin = async () => {
    const [w, s] = await Promise.all([getWritings(), getSpeakings()]);
    setTasks(pickFullMock(pool, new Set([...w.map((x) => x.promptId), ...s.map((x) => x.itemId)])));
    setStage(stages[0]);
  };
  const nextStage = (from: FullStage) => {
    const i = stages.indexOf(from);
    setReady(null);
    setStage(i + 1 < stages.length ? stages[i + 1] : "results");
    if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
  };
  const record = (k: FullStage) => (score: number | null) => setScores((s) => ({ ...s, [k]: score }));
  const onReading = useCallback((r: { score: number }) => {
    setScores((s) => ({ ...s, reading: r.score }));
    setReady("reading");
  }, []);
  const onListening = useCallback((r: { score: number }) => {
    setScores((s) => ({ ...s, listening: r.score }));
    setReady("listening");
  }, []);

  const steps = (
    <ol className={styles.steps} aria-label="Exam sections">
      {stages.map((k) => (
        <li key={k} aria-current={stage === k ? "step" : undefined} className={stage === k ? styles.current : scores[k] !== null ? styles.doneStep : undefined}>
          {LABEL[k]}
        </li>
      ))}
    </ol>
  );

  const all = stages.length === FULL_STAGES.length;
  if (stage === "intro") {
    return (
      <section className={styles.intro}>
        <p>{all ? "The four parts of Linguaskill General, one after another, as on exam day:" : "Writing and Speaking, one after the other, in exam conditions:"}</p>
        <ol>
          {all && (
            <>
              <li>
                <strong>Reading</strong> — adaptive, about 40 minutes.
              </li>
              <li>
                <strong>Listening</strong> — adaptive, each recording at most twice, about 40 minutes.
              </li>
            </>
          )}
          <li>
            <strong>Writing</strong> — an email and an essay under one {WRITING_MINUTES}-minute clock, marked by AI.
          </li>
          <li>
            <strong>Speaking</strong> — one recorded task for each of the four marked parts, marked by AI.
          </li>
        </ol>
        <p className={styles.muted}>
          Allow {all ? "about 2 hours and 20 minutes" : "about 1 hour and 15 minutes"}, with headphones and a microphone. You get an estimated score for each skill and an overall
          score. It uses 6 of your daily AI uses (2 for Writing, 4 for Speaking).
        </p>
        <Button variant="primary" onClick={() => void begin()}>
          {all ? "Start the full mock exam" : "Start the Writing and Speaking mock"}
        </Button>
      </section>
    );
  }

  if (stage === "results") {
    const r = fullMockResult(scores);
    const missing = r.missing.filter((k) => stages.includes(k));
    return (
      <section className={styles.result} aria-label="Full mock result">
        <p className={styles.kicker}>{all ? "Overall estimated score" : "Writing and Speaking estimated score"}</p>
        <p className={styles.score}>{r.score === null ? "—" : `${r.score} · ${r.cefr}`}</p>
        <ul className={styles.skills}>
          {stages.map((k) => (
            <li key={k}>
              <span>{LABEL[k]}</span> <strong>{scores[k] ?? "not marked"}</strong>
            </li>
          ))}
        </ul>
        {missing.length > 0 && <p className={styles.muted}>Not included in the overall score: {missing.map((k) => LABEL[k]).join(", ")}.</p>}
        <p className={styles.muted}>
          An estimate from our exercises and AI marking, not an official Cambridge score. Every result is saved in your progress.
        </p>
        <div className={styles.row}>
          <Link href="/exam/progress">See your progress</Link>
          <Link href="/exam/writing">Read the Writing feedback</Link>
          <Link href="/exam/review">Review your mistakes</Link>
        </div>
      </section>
    );
  }

  return (
    <div>
      {steps}
      {(stage === "reading" || stage === "listening") && ready === stage && (
        <div className={styles.next}>
          <span>
            {LABEL[stage]} finished: <strong>{scores[stage]}</strong>
          </span>
          <Button variant="primary" onClick={() => nextStage(stage)}>
            Continue to {LABEL[stages[stages.indexOf(stage) + 1]]}
          </Button>
        </div>
      )}
      {stage === "reading" && <MockSession key="reading" items={reading} kind="reading" onFinish={onReading} />}
      {stage === "listening" && <MockSession key="listening" items={listening} kind="listening" onFinish={onListening} />}
      {stage === "writing" && tasks && (
        <FullWriting
          email={tasks.email}
          essay={tasks.essay}
          onDone={(s) => {
            record("writing")(s);
            nextStage("writing");
          }}
        />
      )}
      {stage === "speaking" && tasks && (
        <FullSpeaking
          items={tasks.speaking}
          createRecorder={createRecorder}
          onDone={(s) => {
            record("speaking")(s);
            nextStage("speaking");
          }}
        />
      )}
    </div>
  );
}
