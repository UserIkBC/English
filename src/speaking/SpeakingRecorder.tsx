"use client";

import { useEffect, useRef, useState } from "react";
import { PhrasesUsed } from "@/vocab/PhrasesUsed";
import { aiUsed } from "@/ai/useAiStatus";
import { Button } from "@/components/ui/Button";
import type { SpeakingItem } from "@/content/schema/speaking";
import { saveSpeaking, type SpeakingAttempt } from "./attempts";
import { SPEAKING_CRITERIA, type SpeakingFeedback } from "./feedback";
import { RECORD_SECONDS } from "./task";
import { toWav } from "./wav";
import styles from "./speaking.module.css";

/** Microphone recording, as the component needs it (swappable in tests). */
export type Recorder = { start: () => Promise<void>; stop: () => Promise<Blob>; cancel: () => void };

/** The browser's MediaRecorder behind the Recorder interface. */
export function browserRecorder(): Recorder {
  let stream: MediaStream | null = null;
  let rec: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  const release = () => stream?.getTracks().forEach((t) => t.stop());
  return {
    start: async () => {
      if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.start();
    },
    stop: () =>
      new Promise<Blob>((resolve) => {
        if (!rec || rec.state === "inactive") return resolve(new Blob(chunks));
        rec.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: rec?.mimeType || "audio/webm" }));
        };
        rec.stop();
      }),
    cancel: () => {
      if (rec && rec.state !== "inactive") rec.stop();
      release();
    },
  };
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const FAILED = "Couldn't get feedback, try again.";

type Phase = { k: "idle" } | { k: "recording"; started: number } | { k: "recorded"; blob: Blob; url: string; seconds: number } | { k: "sending" } | { k: "done"; feedback: SpeakingFeedback };

/** Shows the examiner's feedback on one recorded answer. */
export function SpeakingFeedbackView({ feedback }: { feedback: SpeakingFeedback }) {
  return (
    <section className={styles.feedback} aria-label="Speaking feedback">
      <p className={styles.score}>
        Estimated score: <strong>{feedback.overall.scale}</strong> · {feedback.overall.cefr}
      </p>
      {!feedback.answeredTask && <p className={styles.warn}>The examiner thinks this answer doesn&apos;t really address the task.</p>}
      <ul className={styles.criteria}>
        {SPEAKING_CRITERIA.map(([key, label]) => (
          <li key={key}>
            <strong>{label}</strong> <span className={styles.muted}>{feedback.criteria[key].score}/5</span>
            <p>{feedback.criteria[key].comment}</p>
          </li>
        ))}
      </ul>
      <h3 className={styles.h3}>What you said</h3>
      <p className={styles.transcript}>{feedback.transcript || "—"}</p>
      {feedback.errors.length > 0 && (
        <>
          <h3 className={styles.h3}>Mistakes</h3>
          <ul className={styles.errors}>
            {feedback.errors.map((e, i) => (
              <li key={i}>
                <s>{e.quote}</s> → <strong>{e.correction}</strong>
                <p className={styles.muted}>{e.explanation}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className={styles.h3}>A stronger version of your answer</h3>
      <p className={styles.modelText}>{feedback.improved}</p>
      <h3 className={styles.h3}>Strengths</h3>
      <ul className={styles.tips}>
        {feedback.strengths.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h3 className={styles.h3}>To improve</h3>
      <ul className={styles.tips}>
        {feedback.tips.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <PhrasesUsed text={feedback.transcript} section="speaking" />
    </section>
  );
}

/**
 * Record an answer to a task with the part's time limit, listen to it and get AI feedback,
 * which is saved (without the audio) to your progress and account.
 */
export function SpeakingRecorder({
  item,
  createRecorder = browserRecorder,
  convert = toWav,
  onGraded,
}: {
  item: SpeakingItem;
  createRecorder?: () => Recorder;
  convert?: (b: Blob) => Promise<Blob>;
  onGraded?: (a: Omit<SpeakingAttempt, "uid" | "updatedAt">) => void;
}) {
  const limit = RECORD_SECONDS[item.part];
  const [phase, setPhase] = useState<Phase>({ k: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const rec = useRef<Recorder | null>(null);

  const stop = async () => {
    if (phase.k !== "recording" || !rec.current) return;
    const seconds = Math.min(limit, Math.max(1, Math.round((Date.now() - phase.started) / 1000)));
    const blob = await rec.current.stop();
    rec.current = null;
    setPhase({ k: "recorded", blob, url: URL.createObjectURL?.(blob) ?? "", seconds });
  };

  useEffect(() => {
    if (phase.k !== "recording") return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [phase.k]);

  const left = phase.k === "recording" ? limit - Math.floor((Math.max(now, phase.started) - phase.started) / 1000) : limit;
  useEffect(() => {
    if (phase.k === "recording" && left <= 0) void stop();
  });

  useEffect(() => () => rec.current?.cancel(), []);

  const start = async () => {
    setError(null);
    const r = createRecorder();
    try {
      await r.start();
    } catch (e) {
      setError(
        e instanceof Error && e.message === "unsupported"
          ? "This browser can't record audio. Try Chrome or Edge."
          : "Couldn't use the microphone. Allow the microphone for this site in the browser and try again.",
      );
      return;
    }
    rec.current = r;
    const t = Date.now();
    setNow(t);
    setPhase({ k: "recording", started: t });
  };

  const send = async () => {
    if (phase.k !== "recorded") return;
    const { blob, seconds } = phase;
    setPhase({ k: "sending" });
    setError(null);
    try {
      const wav = await convert(blob);
      const form = new FormData();
      form.set("itemId", item.id);
      form.set("seconds", String(seconds));
      form.set("audio", wav, "answer.wav");
      const res = await fetch("/api/ai/grade-speaking", { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as (SpeakingFeedback & { error?: string }) | null;
      aiUsed();
      if (!res.ok || !body || body.error) throw new Error(body?.error ?? FAILED);
      const attempt = { part: item.part, itemId: item.id, seconds, result: body, at: Date.now() };
      await saveSpeaking(attempt);
      onGraded?.(attempt);
      setPhase({ k: "done", feedback: body });
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : FAILED);
      setPhase({ k: "recorded", blob, url: URL.createObjectURL?.(blob) ?? "", seconds });
    }
  };

  return (
    <div className={styles.recorder}>
      <div className={styles.recordRow}>
        {phase.k === "idle" && (
          <>
            <Button variant="primary" onClick={() => void start()}>
              Record your answer
            </Button>
            <span className={styles.muted}>Up to {clock(limit)}. You can listen to it before sending it.</span>
          </>
        )}
        {phase.k === "recording" && (
          <>
            <span className={styles.recDot} aria-hidden="true" />
            <span className={styles.clock} aria-live="polite">
              {clock(left)}
            </span>
            <Button variant="primary" onClick={() => void stop()}>
              Stop
            </Button>
          </>
        )}
        {phase.k === "recorded" && (
          <>
            {phase.url && <audio controls src={phase.url} aria-label="Your recording" />}
            <Button variant="primary" onClick={() => void send()}>
              Get feedback
            </Button>
            <Button onClick={() => setPhase({ k: "idle" })}>Record again</Button>
          </>
        )}
        {phase.k === "sending" && <span className={styles.muted}>Listening to your answer… (this can take up to a minute)</span>}
        {phase.k === "done" && <Button onClick={() => setPhase({ k: "idle" })}>Record another answer</Button>}
      </div>
      {error && (
        <p role="alert" className={styles.warn}>
          {error}
        </p>
      )}
      {phase.k === "done" && <SpeakingFeedbackView feedback={phase.feedback} />}
    </div>
  );
}
