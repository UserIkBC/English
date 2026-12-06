"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getVocabEntry } from "@/content/vocabData";
import { SectionLabel } from "@/components/ui/LargeTitle";
import { getDb } from "@/progress/db";
import { deleteCustomWord, type ContentReport } from "./deck";
import { CustomWordForm } from "./CustomWordForm";
import { itemHref } from "./labels";
import { useDeck } from "./useDeck";
import styles from "./vocab.module.css";

export function MyWords() {
  const { custom, ready } = useDeck();
  const mine = custom.filter((w) => w.id.startsWith("mine:") && w.deletedAt == null).sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <>
      <CustomWordForm />
      <SectionLabel>Your words · {mine.length}</SectionLabel>
      {!ready ? null : mine.length === 0 ? (
        <p className={styles.muted}>You haven&apos;t added any words yet.</p>
      ) : (
        <ul className={styles.entries}>
          {mine.map((w) => (
            <li key={w.id} className={styles.entry}>
              <Link href={itemHref(w.id)} className={styles.entryText}>
                <span className={styles.entryTerm}>{w.term}</span>
                <span className={styles.entryEs} lang="es">
                  {w.translation}
                </span>
              </Link>
              <button type="button" className={styles.linkButton} onClick={() => void deleteCustomWord(w.id)} aria-label={`Delete ${w.term}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ReportedList() {
  const [reports, setReports] = useState<ContentReport[] | null>(null);
  const { custom } = useDeck();

  useEffect(() => {
    let alive = true;
    void getDb().then(async (db) => {
      const rs = db ? await db.contentReports.toArray() : [];
      if (alive) setReports(rs.sort((a, b) => b.at - a.at));
    });
    return () => {
      alive = false;
    };
  }, []);

  if (reports === null) return <p className={styles.muted}>Loading…</p>;
  if (reports.length === 0) return <p className={styles.muted}>No reports yet. Use “Report an error” on any entry.</p>;
  const termOf = (id: string) => getVocabEntry(id)?.term ?? custom.find((w) => w.id === id)?.term ?? id;
  return (
    <ul className={styles.entries}>
      {reports.map((r) => (
        <li key={r.uid} className={styles.entry}>
          <Link href={itemHref(r.itemId)} className={styles.entryText}>
            <span className={styles.entryTerm}>{termOf(r.itemId)}</span>
            <span className={styles.entryEs}>{r.comment || "No comment"}</span>
          </Link>
          <span className={styles.badge}>{new Date(r.at).toLocaleDateString("en-GB")}</span>
        </li>
      ))}
    </ul>
  );
}
