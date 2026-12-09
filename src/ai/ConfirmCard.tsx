"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { confirmDeckAction, type PendingAction } from "./clientTools";
import styles from "./assistant.module.css";

/** Asks before the assistant changes the deck. Words not in the bank can be added as the user's own. */
export function ConfirmCard({ action, onDone }: { action: PendingAction; onDone: (output: { done: string } | { cancelled: true }) => void }) {
  const [keep, setKeep] = useState<Set<string>>(() => new Set(action.missing.map((m) => m.term)));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const empty = action.found.length === 0 && action.missing.length === 0;

  const confirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const done = await confirmDeckAction({ ...action, missing: action.missing.filter((m) => keep.has(m.term)) });
      onDone({ done });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <div className={styles.card}>
      <p className={styles.cardTitle}>{action.kind === "add" ? "Add to your deck?" : "Remove from your deck?"}</p>
      {empty ? (
        <p className={styles.muted}>None of these words is in the app or in your deck.</p>
      ) : (
        <ul className={styles.terms}>
          {action.found.map((f) => (
            <li key={f.itemId}>{f.term}</li>
          ))}
          {action.missing.map((m) => (
            <li key={m.term}>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={keep.has(m.term)}
                  onChange={(e) => {
                    const next = new Set(keep);
                    if (e.target.checked) next.add(m.term);
                    else next.delete(m.term);
                    setKeep(next);
                  }}
                />
                <span>
                  {m.term} — {m.translation} <span className={styles.muted}>Not in the bank — add as my word</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {failed && (
        <p className={styles.error} role="alert">
          Couldn&apos;t change your deck, try again.
        </p>
      )}
      <div className={styles.cardActions}>
        {!empty && (
          <Button variant="primary" disabled={busy} onClick={() => void confirm()}>
            Confirm
          </Button>
        )}
        <Button disabled={busy} onClick={() => onDone({ cancelled: true })}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
