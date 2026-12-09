"use client";

import Link from "next/link";
import { VOCAB_LIMITS } from "@/server/syncSchema";
import { useState } from "react";
import { VOCAB_CATEGORIES, type VocabCategory } from "@/content/schema/vocab";
import { Button } from "@/components/ui/Button";
import { getDb, newUid } from "@/progress/db";
import { addToDeck } from "./deck";
import { bankIdForTerm } from "./items";
import { CATEGORY_LABEL, itemHref } from "./labels";
import styles from "./vocab.module.css";

const EMPTY = { term: "", translation: "", definition: "", category: "general-c1" as VocabCategory, example: "", notes: "" };

/** Form for the user's own words. Saved words go straight into the deck. */
export function CustomWordForm({ onSaved, initial }: { onSaved?: () => void; initial?: Partial<typeof EMPTY> }) {
  const [f, setF] = useState({ ...EMPTY, ...initial });
  const [message, setMessage] = useState<string | null>(null);
  const bankId = f.term.trim() ? bankIdForTerm(f.term) : undefined;
  const canSave = f.term.trim() !== "" && f.translation.trim() !== "";

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    const db = await getDb();
    if (!db) {
      setMessage("This browser can't save data.");
      return;
    }
    const now = Date.now();
    const id = `mine:${newUid()}`;
    const opt = (s: string) => (s.trim() ? s.trim() : undefined);
    await db.vocabCustom.put({
      id,
      term: f.term.trim(),
      translation: f.translation.trim(),
      definition: opt(f.definition),
      category: f.category,
      example: opt(f.example),
      notes: opt(f.notes),
      updatedAt: now,
      deletedAt: null,
    });
    await addToDeck(id, "mine", now);
    setMessage(`“${f.term.trim()}” saved and added to your deck.`);
    setF(EMPTY);
    onSaved?.();
  }

  return (
    <form className={styles.form} onSubmit={save}>
      <label className={styles.field}>
        Term
        <input value={f.term} onChange={set("term")} maxLength={VOCAB_LIMITS.term} autoComplete="off" />
      </label>
      {bankId && (
        <div className={styles.notice}>
          This word is already in the bank. <Link href={itemHref(bankId)}>See the entry</Link>
          <div style={{ marginTop: 8 }}>
            <Button
              onClick={async () => {
                await addToDeck(bankId, "bank");
                setMessage("Bank entry added to your deck.");
                setF(EMPTY);
                onSaved?.();
              }}
            >
              Add the bank entry
            </Button>
          </div>
        </div>
      )}
      <label className={styles.field}>
        Spanish translation
        <input value={f.translation} onChange={set("translation")} maxLength={VOCAB_LIMITS.translation} autoComplete="off" />
      </label>
      <label className={styles.field}>
        Definition (optional)
        <input value={f.definition} onChange={set("definition")} maxLength={VOCAB_LIMITS.definition} autoComplete="off" />
      </label>
      <label className={styles.field}>
        Category
        <select value={f.category} onChange={set("category")}>
          {VOCAB_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Example sentence (optional, unlocks typing practice)
        <textarea rows={2} value={f.example} onChange={set("example")} maxLength={VOCAB_LIMITS.example} />
      </label>
      <label className={styles.field}>
        Notes (optional)
        <textarea rows={2} value={f.notes} onChange={set("notes")} maxLength={VOCAB_LIMITS.notes} />
      </label>
      <div>
        <Button type="submit" variant="primary" disabled={!canSave}>
          Save
        </Button>
      </div>
      {message && (
        <p role="status" className={styles.muted}>
          {message}
        </p>
      )}
    </form>
  );
}
