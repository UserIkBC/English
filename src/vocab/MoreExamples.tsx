"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { AI_STATE_MESSAGE, aiUsed, useAiStatus } from "@/ai/useAiStatus";
import { saveExtraExample } from "./extraExamples";
import styles from "./vocab.module.css";

const FAILED = "Couldn't get examples, try again.";

async function requestExamples(itemId: string): Promise<{ ok: true; sentences: string[] } | { ok: false; message: string }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, message: "Offline." };
  try {
    const res = await fetch("/api/ai/examples", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    const body = (await res.json().catch(() => null)) as { sentences?: string[]; error?: string } | null;
    aiUsed();
    if (!res.ok || !body?.sentences) return { ok: false, message: body?.error ?? FAILED };
    return { ok: true, sentences: body.sentences };
  } catch {
    return { ok: false, message: FAILED };
  }
}

/** Asks the AI for new example sentences for a bank word. Nothing is stored until Save. */
export function MoreExamples({ itemId }: { itemId: string }) {
  const ai = useAiStatus();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [sentences, setSentences] = useState<string[]>([]);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const ask = async () => {
    setBusy(true);
    setMessage(null);
    const r = await requestExamples(itemId);
    if (r.ok) {
      setSentences(r.sentences);
      setSaved(new Set());
    } else setMessage(r.message);
    setBusy(false);
  };

  const save = async (s: string) => {
    await saveExtraExample(itemId, s);
    setSaved((x) => new Set(x).add(s));
  };

  const note = AI_STATE_MESSAGE[ai.state];
  return (
    <div className={styles.moreExamples}>
      {sentences.length > 0 && (
        <ul className={styles.aiExamples}>
          {sentences.map((s) => (
            <li key={s}>
              <span className={styles.example}>{s}</span>
              {saved.has(s) ? (
                <span className={styles.muted}>Saved</span>
              ) : (
                <button type="button" className={styles.linkButton} onClick={() => void save(s)}>
                  Save
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Button disabled={busy || ai.state !== "ready"} onClick={() => void ask()}>
        {busy ? "Thinking…" : "More examples"}
      </Button>
      {note && <p className={styles.muted}>{note}</p>}
      {message && (
        <p className={styles.muted} role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
