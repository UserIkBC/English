"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { getVocabEntry } from "@/content/vocabData";
import { getDb } from "@/progress/db";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { itemHref } from "@/vocab/labels";
import { addWordToNote, removeWordFromNote, type Note } from "./notes";
import styles from "./notes.module.css";

type Shown = { id: string; term: string; translation: string };

async function describe(ids: string[]): Promise<Shown[]> {
  const db = await getDb();
  const out: Shown[] = [];
  for (const id of ids) {
    const bank = getVocabEntry(id);
    if (bank) {
      out.push({ id, term: bank.term, translation: bank.translation });
      continue;
    }
    const mine = await db?.vocabCustom.get(id);
    if (mine && mine.deletedAt === null) out.push({ id, term: mine.term, translation: mine.translation });
  }
  return out;
}

/** The note's own word list: add words (they also go into your deck) and practise just these. */
export function NoteWords({ note }: { note: Note }) {
  const ids = note.words ?? [];
  const key = ids.join("|");
  const [shown, setShown] = useState<Shown[]>([]);
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => void describe(key ? key.split("|") : []).then((s) => alive && setShown(s));
    load();
    window.addEventListener(VOCAB_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(VOCAB_CHANGED, load);
    };
  }, [key]);

  async function add(e: FormEvent) {
    e.preventDefault();
    const r = await addWordToNote(note.id, { term, translation });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setTerm("");
    setTranslation("");
  }

  return (
    <section className={styles.words} aria-label="Words to practise">
      <h3 className={styles.wordsTitle}>Words to practise</h3>
      {shown.length > 0 ? (
        <ul className={styles.wordList}>
          {shown.map((w) => (
            <li key={w.id}>
              <Link href={itemHref(w.id)}>{w.term}</Link> <span className={styles.muted}>{w.translation}</span>
              <button type="button" className={styles.removeWord} aria-label={`Remove ${w.term} from this note`} onClick={() => void removeWordFromNote(note.id, w.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>Add the words from this note that you want to learn. They also go into your review deck.</p>
      )}
      <form className={styles.wordForm} onSubmit={add}>
        <input aria-label="Word or expression" placeholder="Word or expression" value={term} onChange={(e) => setTerm(e.target.value)} />
        <input aria-label="Spanish translation" placeholder="Spanish translation" value={translation} onChange={(e) => setTranslation(e.target.value)} />
        <Button type="submit">Add word</Button>
      </form>
      {error && (
        <p role="alert" className={styles.muted}>
          {error}
        </p>
      )}
      {shown.length > 0 && (
        <Link className={styles.practise} href={`/vocab/practice?ids=${shown.map((w) => encodeURIComponent(w.id)).join(",")}`}>
          Practise these words
        </Link>
      )}
    </section>
  );
}
