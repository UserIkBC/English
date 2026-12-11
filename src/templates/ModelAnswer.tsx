"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AI_STATE_MESSAGE, aiUsed, useAiStatus } from "@/ai/useAiStatus";
import study from "@/study/study.module.css";
import styles from "./templates.module.css";

const FAILED = "Couldn't write the answer, try again.";

export type TemplateTask = { id: string; text: string };

/** A model answer to a real exam task, written by the AI with this template. Costs one AI use. */
export function ModelAnswer({ templateId, tasks }: { templateId: string; tasks: TemplateTask[] }) {
  const ai = useAiStatus();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const task = tasks[index];
  if (!task) return null;

  const other = () => {
    setIndex((index + 1 + Math.floor(Math.random() * Math.max(1, tasks.length - 1))) % tasks.length);
    setAnswer(null);
    setMessage(null);
  };
  const write = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/ai/template-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, taskId: task.id }),
      });
      const body = (await res.json().catch(() => null)) as { answer?: string; error?: string } | null;
      aiUsed();
      if (!res.ok || !body?.answer) setMessage(body?.error ?? FAILED);
      else setAnswer(body.answer);
    } catch {
      setMessage(FAILED);
    }
    setBusy(false);
  };

  const note = AI_STATE_MESSAGE[ai.state];
  return (
    <section className={study.card} aria-label="Model answer">
      <h2 className={study.h2}>Model answer</h2>
      <p className={study.muted}>See the template at work on a real exam task, then try the same task yourself.</p>
      <p className={styles.task}>{task.text}</p>
      <div className={study.row}>
        <Button variant="primary" disabled={busy || ai.state !== "ready"} onClick={() => void write()}>
          {busy ? "Writing…" : "Write a model answer (1 AI use)"}
        </Button>
        {tasks.length > 1 && (
          <Button disabled={busy} onClick={other}>
            Another task
          </Button>
        )}
      </div>
      {note && <p className={study.muted}>{note}</p>}
      {message && (
        <p className={study.muted} role="alert">
          {message}
        </p>
      )}
      {answer && <p className={styles.answer}>{answer}</p>}
    </section>
  );
}
