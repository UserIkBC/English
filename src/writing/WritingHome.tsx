"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getWritings, setWritingResult, WRITING_CHANGED, type WritingAttempt } from "./attempts";
import { FeedbackView } from "./FeedbackView";
import { requestFeedback } from "./grade";
import styles from "./writing.module.css";

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function HistoryRow({ w }: { w: WritingAttempt }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const grade = async () => {
    setBusy(true);
    setMessage(null);
    const r = await requestFeedback(w.promptId, w.text);
    if (r.ok) {
      await setWritingResult(w.uid, r.feedback);
      setOpen(true);
    } else setMessage(r.message);
    setBusy(false);
  };

  return (
    <li className={styles.historyRow}>
      <div className={styles.historyHead}>
        <span>
          {date(w.at)} · Part {w.part} · {w.words} words
        </span>
        {w.result ? (
          <button type="button" className={styles.link} aria-expanded={open} onClick={() => setOpen(!open)}>
            {w.result.overall.cefr} · {w.result.overall.scale}
          </button>
        ) : (
          <span className={styles.muted}>Not graded yet</span>
        )}
      </div>
      {!w.result && (
        <Button disabled={busy} onClick={() => void grade()}>
          {busy ? "Getting feedback…" : "Get feedback"}
        </Button>
      )}
      {message && (
        <p className={styles.message} role="alert">
          {message}
        </p>
      )}
      {open && w.result && <FeedbackView text={w.text} feedback={w.result} part={w.part} />}
    </li>
  );
}

/** Past writings on this device (and from the account), newest first. */
export function WritingHistory() {
  const [list, setList] = useState<WritingAttempt[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void getWritings().then((l) => alive && setList(l));
    load();
    window.addEventListener(WRITING_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(WRITING_CHANGED, load);
    };
  }, []);
  if (!list) return null;
  if (!list.length) return <p className={styles.muted}>No writings yet.</p>;
  return (
    <ul className={styles.history}>
      {list.map((w) => (
        <HistoryRow key={w.uid} w={w} />
      ))}
    </ul>
  );
}
