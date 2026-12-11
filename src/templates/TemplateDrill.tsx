"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { AI_STATE_MESSAGE, aiUsed, useAiStatus } from "@/ai/useAiStatus";
import type { Template } from "@/content/schema/templates";
import study from "@/study/study.module.css";
import { countWords } from "@/writing/feedback";
import { assembleDrill, DRILL_MIN_WORDS, DRILL_MINUTES, drillGaps } from "./drill";
import type { TemplateTask } from "./ModelAnswer";
import { Slotted } from "./TemplateView";
import styles from "./templates.module.css";

const FAILED = "Couldn't mark your gaps, try again.";
const VERDICT = { great: "C2 ✓", ok: "Correct but plain", weak: "Needs work" } as const;

type Feedback = {
  level: string;
  summary: string;
  gaps: { block: string; slot: string; verdict: keyof typeof VERDICT; comment: string; better: string }[];
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Practice: fill only the gaps of the template for a real exam task, against the clock; the AI marks each gap. */
export function TemplateDrill({ template, tasks }: { template: Template; tasks: TemplateTask[] }) {
  const ai = useAiStatus();
  const gaps = drillGaps(template);
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (startedAt === null || feedback) return;
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [startedAt, feedback]);

  const task = tasks[index];
  if (!task || !gaps.length) return null;

  const text = assembleDrill(template, values);
  const words = countWords(text);
  const min = DRILL_MIN_WORDS[template.section];
  const target = DRILL_MINUTES[template.section];

  const reset = (next: number) => {
    setIndex(next);
    setValues({});
    setStartedAt(null);
    setSeconds(0);
    setFeedback(null);
    setMessage(null);
  };
  const check = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/ai/template-drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: template.id, taskId: task.id, values }),
      });
      const body = (await res.json().catch(() => null)) as { feedback?: Feedback; error?: string } | null;
      aiUsed();
      if (!res.ok || !body?.feedback) setMessage(body?.error ?? FAILED);
      else setFeedback(body.feedback);
    } catch {
      setMessage(FAILED);
    }
    setBusy(false);
  };

  const note = AI_STATE_MESSAGE[ai.state];
  return (
    <section className={study.card} aria-label="Practise with a real task">
      <h2 className={study.h2}>Practise with a real task</h2>
      <p className={study.muted}>
        Write only what goes in the gaps, as you would in the exam (aim for about {target} min). Then the AI tells you which gaps are already C2 and
        how to improve the rest.
      </p>
      <p className={styles.task}>{task.text}</p>
      {tasks.length > 1 && (
        <div className={study.row}>
          <Button disabled={busy} onClick={() => reset((index + 1 + Math.floor(Math.random() * Math.max(1, tasks.length - 1))) % tasks.length)}>
            Another task
          </Button>
        </div>
      )}
      <ol className={styles.drill}>
        {gaps.map((g, i) => (
          <li key={g.key}>
            {(i === 0 || gaps[i - 1].block !== g.block) && (
              <p className={styles.drillHint}>
                <strong>{g.block}:</strong> <Slotted text={g.hint} />
              </p>
            )}
            <label className={styles.drillGap}>
              <mark className={styles.slot}>{g.slot}</mark>
              <textarea
                aria-label={`${g.block} · ${g.slot}`}
                rows={1}
                maxLength={800}
                value={values[g.key] ?? ""}
                onChange={(e) => {
                  if (startedAt === null) setStartedAt(Date.now());
                  setValues((v) => ({ ...v, [g.key]: e.target.value }));
                }}
              />
            </label>
          </li>
        ))}
      </ol>
      <div className={styles.drillText} aria-label="Your text" role="region">
        {text.split("\n\n").map((p, i) => (
          <p key={i} style={{ whiteSpace: "pre-line" }}>
            {p}
          </p>
        ))}
      </div>
      <p className={study.muted}>
        {words} words{min ? ` · minimum ${min}` : ""} · {clock(seconds)} of about {target}:00
      </p>
      <div className={study.row}>
        <Button variant="primary" disabled={busy || ai.state !== "ready"} onClick={() => void check()}>
          {busy ? "Marking…" : "Check my gaps (1 AI use)"}
        </Button>
      </div>
      {note && <p className={study.muted}>{note}</p>}
      {message && (
        <p className={study.muted} role="alert">
          {message}
        </p>
      )}
      {feedback && (
        <div className={styles.drillResult}>
          <p className={styles.drillLevel}>Level of your gaps: {feedback.level}</p>
          <p>{feedback.summary}</p>
          <ul>
            {feedback.gaps.map((g, i) => (
              <li key={i} data-verdict={g.verdict}>
                <strong>
                  {g.block} · {g.slot}
                </strong>{" "}
                — {VERDICT[g.verdict]}. {g.comment}
                {g.verdict !== "great" && g.better && (
                  <>
                    <br />→ <em>{g.better}</em>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
