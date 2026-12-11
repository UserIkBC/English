"use client";

import { useEffect, useRef, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { Button } from "@/components/ui/Button";
import type { PronunciationItem } from "@/content/schema/pronunciation";
import { AudioPlayer } from "@/exam/renderers/AudioPlayer";
import { browserRecorder, type Recorder } from "@/speaking/SpeakingRecorder";
import { toWav } from "@/speaking/wav";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { getPref, setPref } from "@/vocab/prefs";
import styles from "@/study/study.module.css";
import type { PronunciationFeedback } from "./feedback";

/** Synced preference: best score (0–100) for each sentence. */
export const PRON_SCORES_KEY = "pronScores";
const MAX_SECONDS = 15;
const FAILED = "Couldn't check your pronunciation, try again.";

export type PronunciationCard = PronunciationItem & { src: string | null };
type Phase = { k: "idle" } | { k: "recording" } | { k: "recorded"; blob: Blob; url: string } | { k: "sending" } | { k: "done"; feedback: PronunciationFeedback };

async function readScores(): Promise<Record<string, number>> {
  const v = await getPref<Record<string, number>>(PRON_SCORES_KEY);
  return v && typeof v === "object" ? v : {};
}

function Practice({
  item,
  onScored,
  onNext,
  createRecorder = browserRecorder,
  convert = toWav,
}: {
  item: PronunciationCard;
  onScored: (score: number) => void;
  onNext?: () => void;
  createRecorder?: () => Recorder;
  convert?: (b: Blob) => Promise<Blob>;
}) {
  const [phase, setPhase] = useState<Phase>({ k: "idle" });
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      rec.current?.cancel();
    },
    [],
  );

  const stop = async () => {
    if (timer.current) clearTimeout(timer.current);
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    const blob = await r.stop();
    setPhase({ k: "recorded", blob, url: typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : "" });
  };
  const start = async () => {
    setError(null);
    try {
      const r = createRecorder();
      await r.start();
      rec.current = r;
      setPhase({ k: "recording" });
      timer.current = setTimeout(() => void stop(), MAX_SECONDS * 1000);
    } catch (e) {
      setError(
        e instanceof Error && e.message === "unsupported"
          ? "This browser can't record audio. Try Chrome or Edge."
          : "Couldn't use the microphone. Allow the microphone for this site in the browser and try again.",
      );
    }
  };
  const send = async (blob: Blob) => {
    setPhase({ k: "sending" });
    setError(null);
    try {
      const form = new FormData();
      form.set("itemId", item.id);
      form.set("audio", await convert(blob), "repeat.wav");
      const res = await fetch("/api/ai/pronounce", { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as (PronunciationFeedback & { error?: string }) | null;
      if (!res.ok || !body || body.error) throw new Error(body?.error ?? FAILED);
      setPhase({ k: "done", feedback: body });
      onScored(body.score);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : FAILED);
      setPhase({ k: "recorded", blob, url: "" });
    }
  };

  return (
    <section className={styles.card} aria-label="Repeat the sentence">
      <p className={styles.kicker}>{item.focus}</p>
      <p className={styles.sentence}>{item.text}</p>
      <p className={styles.why}>{item.tip}</p>
      <AudioPlayer label="Listen to the model" src={item.src} clip={{ segments: [{ speaker: "Speaker", voice: item.voice, text: item.text }] }} />
      <div className={styles.row}>
        {phase.k === "recording" ? (
          <Button variant="primary" onClick={() => void stop()}>
            Stop
          </Button>
        ) : (
          <Button variant={phase.k === "idle" ? "primary" : "secondary"} disabled={phase.k === "sending"} onClick={() => void start()}>
            {phase.k === "idle" ? "Record" : "Record again"}
          </Button>
        )}
        {phase.k === "recorded" && (
          <>
            {phase.url && <audio controls src={phase.url} aria-label="Your recording" />}
            <Button variant="primary" onClick={() => void send(phase.blob)}>
              Check my pronunciation
            </Button>
          </>
        )}
        {phase.k === "recording" && <span className={styles.muted}>Recording… (up to {MAX_SECONDS} s)</span>}
        {phase.k === "sending" && <span className={styles.muted}>Listening to your recording…</span>}
      </div>
      {error && (
        <p role="alert" className={styles.bad}>
          {error}
        </p>
      )}
      {phase.k === "done" && (
        <section aria-label="Pronunciation feedback" className={styles.feedback}>
          <p className={styles.sentence}>
            <strong>{phase.feedback.score}</strong>
            <span className={styles.muted}> / 100</span>
          </p>
          <p>
            <span className={styles.muted}>What we heard: </span>
            {phase.feedback.heard}
          </p>
          {phase.feedback.sounds.length > 0 && (
            <ul className={styles.list}>
              {phase.feedback.sounds.map((s) => (
                <li key={s.word}>
                  <span className={styles.phrase}>{s.word}</span> — {s.problem}
                  <p className={styles.why}>{s.tip}</p>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.why}>{phase.feedback.comment}</p>
        </section>
      )}
      {onNext && (
        <div className={styles.row}>
          <Button onClick={onNext}>Next sentence</Button>
        </div>
      )}
    </section>
  );
}

/** Sentences grouped by the sound they practise; listen, record yourself and get AI feedback. */
export function PronunciationHome({ items, createRecorder, convert }: { items: PronunciationCard[]; createRecorder?: () => Recorder; convert?: (b: Blob) => Promise<Blob> }) {
  const focuses = [...new Set(items.map((i) => i.focus))];
  const [focus, setFocus] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});

  useEffect(() => {
    let alive = true;
    const load = () => void readScores().then((s) => alive && setScores(s));
    load();
    window.addEventListener(SYNCED, load);
    window.addEventListener(VOCAB_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(SYNCED, load);
      window.removeEventListener(VOCAB_CHANGED, load);
    };
  }, []);

  const scored = async (id: string, score: number) => {
    const all = await readScores();
    if ((all[id] ?? -1) < score) await setPref(PRON_SCORES_KEY, { ...all, [id]: score });
  };
  const group = items.filter((i) => i.focus === focus);
  const item = group[index];

  return (
    <div>
      <div className={styles.row} role="group" aria-label="Sounds">
        {focuses.map((f) => {
          const list = items.filter((i) => i.focus === f);
          const done = list.filter((i) => scores[i.id] !== undefined).length;
          return (
            <Button
              key={f}
              aria-pressed={focus === f}
              onClick={() => {
                setFocus(f);
                setIndex(0);
              }}
            >
              {f} ({done}/{list.length})
            </Button>
          );
        })}
      </div>
      {item ? (
        <div style={{ marginTop: 16 }}>
          <p className={styles.muted}>
            Sentence {index + 1} of {group.length}
            {scores[item.id] !== undefined ? ` · your best: ${scores[item.id]}` : ""}
          </p>
          <Practice
            key={item.id}
            item={item}
            createRecorder={createRecorder}
            convert={convert}
            onScored={(s) => void scored(item.id, s)}
            onNext={() => setIndex((index + 1) % group.length)}
          />
        </div>
      ) : (
        <p className={styles.muted} style={{ marginTop: 16 }}>
          Choose a sound to practise. Each check uses one of your daily AI uses.
        </p>
      )}
    </div>
  );
}
