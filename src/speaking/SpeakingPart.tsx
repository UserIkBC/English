"use client";

import { useState } from "react";
import { useAiScreen } from "@/ai/AiScreenContext";
import { Button } from "@/components/ui/Button";
import type { SpeakingItem, SpeakingPartInfo } from "@/content/schema/speaking";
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

/** One Speaking part: what happens, tips, useful phrases, a random task and every task to prepare. */
export function SpeakingPart({ part, items }: { part: SpeakingPartInfo; items: SpeakingItem[] }) {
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

      <div className={styles.pickRow}>
        <Button variant="primary" onClick={pick}>
          Pick one for me
        </Button>
        <span className={styles.muted}>Practise out loud, then look at the next one.</span>
      </div>
      {picked && (
        <section className={styles.picked} aria-label="Your task">
          <SpeakingTask item={picked} />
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
