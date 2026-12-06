"use client";

import { useSearchParams } from "next/navigation";
import { EntryCard } from "./EntryCard";
import { itemFromCustom } from "./items";
import { useDeck } from "./useDeck";
import styles from "./vocab.module.css";

/** Entry page for words stored in the browser (your own words and story expressions). */
export function CustomEntry() {
  const id = useSearchParams().get("id") ?? "";
  const { custom, ready } = useDeck();
  if (!ready) return <p className={styles.muted}>Loading…</p>;
  const w = custom.find((x) => x.id === id && x.deletedAt == null);
  if (!w) return <p className={styles.muted}>This word is not in your vocabulary.</p>;
  return <EntryCard item={itemFromCustom(w)} />;
}
