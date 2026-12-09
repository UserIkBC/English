"use client";

import { useEffect, useState } from "react";
import { useAiScreen } from "@/ai/AiScreenContext";
import { Button } from "@/components/ui/Button";
import type { SpeakingItem, SpeakingPartInfo } from "@/content/schema/speaking";
import type { SpeakingModel } from "@/content/schema/speakingModels";
import { openAssistant } from "@/ai/explain";
import styles from "./speaking.module.css";

/** One task as it would appear in the exam (for the summary part, the key points you would hear). */
export function SpeakingTask({ item }: { item: SpeakingItem }) {
  switch (item.part) {
    case "warmup":
      return <p className={styles.question}>{item.question}</p>;
    case "presentation":
      return (
        <>
          <p className={styles.question}>{item.title}</p>
          <p className={styles.label}>Talk about:</p>
          <ul className={styles.points}>
            {item.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </>
      );
    case "summary":
      return (
        <>
          <p className={styles.question}>{item.setting}</p>
          <p className={styles.label}>Key points you hear — summarise them in 40 seconds:</p>
          <ol className={styles.points}>
            {item.keyPoints.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ol>
          <p className={styles.label}>Then your colleague asks:</p>
          <ol className={styles.points}>
            {item.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </>
      );
    case "recommendation":
      return (
        <>
          <p className={styles.label}>Message from {item.from}:</p>
          <p className={styles.message}>{item.message}</p>
          <p className={styles.label}>Options:</p>
          <ul className={styles.options}>
            {item.options.map((o) => (
              <li key={o.name}>
                <strong>{o.name}</strong>
                <span>{o.details}</span>
              </li>
            ))}
          </ul>
        </>
      );
    case "argument":
      return (
        <>
          <p className={styles.question}>“{item.statement}”</p>
          <p className={styles.label}>Give arguments for and against, then your conclusion with reasons.</p>
        </>
      );
  }
}

/** A short text of a task, for the assistant. */
function taskText(item: SpeakingItem): string {
  switch (item.part) {
    case "warmup":
      return item.question;
    case "presentation":
      return `${item.title} — ${item.points.join("; ")}`;
    case "summary":
      return `${item.setting} Key points: ${item.keyPoints.join(" ")} Follow-up questions: ${item.questions.join(" ")}`;
    case "recommendation":
      return `${item.from}: ${item.message} Options: ${item.options.map((o) => `${o.name} (${o.details})`).join("; ")}`;
    case "argument":
      return item.statement;
  }
}

/** Official speaking times, where Cambridge publishes them. */
const SECONDS: Partial<Record<SpeakingItem["part"], number>> = { presentation: 60, summary: 40 };

/** What the exam would say aloud, as [button label, text]. */
function spokenParts(item: SpeakingItem): [string, string][] {
  switch (item.part) {
    case "warmup":
      return [["Listen to the question", item.question]];
    case "presentation":
      return [["Listen to the task", `${item.title} Talk about: ${item.points.join(". ")}.`]];
    case "summary":
      return [
        ["Listen to the key points", `${item.setting} ${item.keyPoints.join(" ")}`],
        ["Listen to the questions", item.questions.join(" ")],
      ];
    case "recommendation":
      return [["Listen to the message", item.message]];
    case "argument":
      return [["Listen to the statement", item.statement]];
  }
}

function speak(text: string) {
  const synth = globalThis.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.95;
  const voice = synth.getVoices?.().find((v) => v.lang === "en-GB");
  if (voice) u.voice = voice;
  synth.speak(u);
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The chosen task with exam-like practice: hear it, hide the text, and time yourself. */
function ExamPractice({ item }: { item: SpeakingItem }) {
  const [hidden, setHidden] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  // Only rendered after a click, so reading the browser here is safe.
  const [canSpeak] = useState(() => Boolean(globalThis.speechSynthesis));
  const seconds = SECONDS[item.part];
  useEffect(() => () => globalThis.speechSynthesis?.cancel(), []);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  return (
    <>
      <div className={styles.practice}>
        {canSpeak &&
          spokenParts(item).map(([label, text]) => (
            <Button key={label} variant="secondary" onClick={() => speak(text)}>
              {label}
            </Button>
          ))}
        <Button variant="secondary" onClick={() => setHidden(!hidden)}>
          {hidden ? "Show the text" : "Hide the text"}
        </Button>
        {seconds &&
          (left === null ? (
            <Button variant="secondary" onClick={() => setLeft(seconds)}>
              {`Start ${mmss(seconds)} timer`}
            </Button>
          ) : (
            <>
              <span className={styles.clock} role="timer" aria-live="off">
                {left > 0 ? mmss(left) : "Time's up"}
              </span>
              <Button variant="secondary" onClick={() => setLeft(null)}>
                Reset
              </Button>
            </>
          ))}
      </div>
      {hidden ? <p className={styles.muted}>Text hidden: listen and answer as you would in the exam.</p> : <SpeakingTask item={item} />}
    </>
  );
}

/** One Speaking part: what happens, tips, useful phrases, a random task and every task to prepare. */
type Vocab = Record<string, { term: string; meaning: string }[]>;

/** Topic expressions and a button that asks the assistant for ideas and a model answer for this task. */
function TaskSupport({ item, part, vocab }: { item: SpeakingItem; part: SpeakingPartInfo; vocab: Vocab }) {
  const words = vocab[item.topic] ?? [];
  return (
    <div className={styles.support}>
      {words.length > 0 && (
        <>
          <h3 className={styles.h3}>Useful expressions: {item.topic}</h3>
          <ul className={styles.vocab}>
            {words.map((w) => (
              <li key={w.term}>
                <strong>{w.term}</strong> <span className={styles.muted}>— {w.meaning}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <Button
        onClick={() =>
          openAssistant(
            `Linguaskill Speaking, ${part.label}. Task: ${taskText(item)} Give me 4–5 ideas I could use, a short plan, and a C1-level model answer of the right length for this part.`,
          )
        }
      >
        Ideas and a model answer
      </Button>
    </div>
  );
}

/** A worked example for the part: the task, how the answer is built and the answer itself. */
function ModelAnswer({ model }: { model: SpeakingModel }) {
  return (
    <section className={styles.card} aria-label="Model answer">
      <h2 className={styles.h2}>Model answer (C1)</h2>
      <p className={styles.muted}>{model.task}</p>
      <h3 className={styles.h3}>How it&apos;s built</h3>
      <ol className={styles.tips}>
        {model.outline.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <details>
        <summary>Show the answer</summary>
        <p className={styles.modelText}>{model.answer}</p>
      </details>
    </section>
  );
}

export function SpeakingPart({
  part,
  items,
  vocab = {},
  model,
}: {
  part: SpeakingPartInfo;
  items: SpeakingItem[];
  vocab?: Vocab;
  model?: SpeakingModel;
}) {
  const [picked, setPicked] = useState<SpeakingItem | null>(null);
  useAiScreen(
    [
      `Speaking practice — ${part.label} (Linguaskill General). ${part.what} Timing: ${part.timing}.`,
      picked ? `Task on screen: ${taskText(picked)}` : `The user is looking at the list of ${items.length} tasks for this part.`,
    ].join("\n"),
  );

  const pick = () => {
    const others = items.filter((i) => i.id !== picked?.id);
    const pool = others.length ? others : items;
    setPicked(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <>
      <section className={styles.card} aria-labelledby="what">
        <h2 id="what" className={styles.h2}>
          What you do
        </h2>
        <p>{part.what}</p>
        <p className={styles.timing}>Time: {part.timing === "Not published" ? "not published by Cambridge" : part.timing}</p>
      </section>

      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="tips">
          <h2 id="tips" className={styles.h2}>
            Tips
          </h2>
          <ul className={styles.tips}>
            {part.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section className={styles.card} aria-labelledby="phrases">
          <h2 id="phrases" className={styles.h2}>
            Useful phrases
          </h2>
          <ul className={styles.phrases}>
            {part.phrases.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      </div>

      {model && <ModelAnswer model={model} />}

      <div className={styles.pickRow}>
        <Button variant="primary" onClick={pick}>
          Pick one for me
        </Button>
        <span className={styles.muted}>Practise out loud, then look at the next one.</span>
      </div>
      {picked && (
        <section className={styles.picked} aria-label="Your task">
          <ExamPractice key={picked.id} item={picked} />
          <TaskSupport item={picked} part={part} vocab={vocab} />
        </section>
      )}

      <h2 className={styles.listTitle}>All tasks ({items.length})</h2>
      <ol className={styles.all} aria-label="All tasks">
        {items.map((i) => (
          <li key={i.id} className={styles.item}>
            <span className={styles.topic}>{i.topic}</span>
            <SpeakingTask item={i} />
          </li>
        ))}
      </ol>
    </>
  );
}
