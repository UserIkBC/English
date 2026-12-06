"use client";

import Link from "next/link";
import { useState } from "react";
import { LEGAL_AREAS, type LegalArea, type VocabCategory } from "@/content/schema/vocab";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/LargeTitle";
import { addToDeck } from "./deck";
import { LEGAL_AREA_LABEL, itemHref } from "./labels";
import { practiceHref } from "./practice";
import { useDeck } from "./useDeck";
import ui from "@/components/ui/ui.module.css";
import styles from "./vocab.module.css";

export type EntryLite = { id: string; term: string; translation: string; level: "B2" | "C1" | "C2"; legalArea?: LegalArea };

const LEVEL_ORDER = { C1: 0, C2: 1, B2: 2 } as const;

/** The first `n` entries not yet in the deck, C1 and C2 before B2, keeping file order otherwise. */
export function nextNew(entries: EntryLite[], inDeck: Set<string>, n = 10): EntryLite[] {
  return entries
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => !inDeck.has(e.id))
    .sort((a, b) => LEVEL_ORDER[a.e.level] - LEVEL_ORDER[b.e.level] || a.i - b.i)
    .slice(0, n)
    .map(({ e }) => e);
}

export function CategoryView({ category, entries, grouped = false }: { category: VocabCategory; entries: EntryLite[]; grouped?: boolean }) {
  const { deck, ready } = useDeck();
  const [busy, setBusy] = useState(false);
  const inDeck = new Set(deck.map((c) => c.itemId));
  const pending = nextNew(entries, inDeck);
  const inCategory = entries.filter((e) => inDeck.has(e.id)).length;

  async function addTen() {
    setBusy(true);
    const now = Date.now();
    for (const e of pending) await addToDeck(e.id, "bank", now);
    setBusy(false);
  }

  const list = (xs: EntryLite[]) => (
    <ul className={styles.entries}>
      {xs.map((e) => (
        <li key={e.id} className={styles.entry}>
          <Link href={itemHref(e.id)} className={styles.entryText}>
            <span className={styles.entryTerm}>{e.term}</span>
            <span className={styles.entryEs} lang="es">
              {e.translation}
            </span>
          </Link>
          {inDeck.has(e.id) && <span className={`${styles.badge} ${styles.inDeck}`}>In deck</span>}
          <span className={styles.badge}>{e.level}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className={styles.toolbar}>
        <Button variant="primary" onClick={() => void addTen()} disabled={!ready || busy || pending.length === 0}>
          {pending.length === 0 ? "All in your deck" : `Add ${pending.length === 10 ? 10 : pending.length} new`}
        </Button>
        <Link href={`/vocab/review?category=${category}`} className={ui.button}>
          Review this category
        </Link>
        <Link href={practiceHref({ categories: [category] })} className={ui.button}>
          Practise this category
        </Link>
        <span className={styles.muted}>
          {inCategory} of {entries.length} in your deck
        </span>
      </div>
      {grouped
        ? LEGAL_AREAS.map((area) => {
            const xs = entries.filter((e) => e.legalArea === area);
            if (!xs.length) return null;
            return (
              <section key={area}>
                <SectionLabel>
                  {LEGAL_AREA_LABEL[area]} · {xs.length}
                </SectionLabel>
                {list(xs)}
                <p style={{ margin: "8px 0 0" }}>
                  <Link href={`/vocab/review?category=legal&area=${area}`} className={styles.linkButton}>
                    Review {LEGAL_AREA_LABEL[area]}
                  </Link>{" "}
                  <Link href={practiceHref({ categories: ["legal"], area })} className={styles.linkButton}>
                    Practise this area
                  </Link>
                </p>
              </section>
            );
          })
        : list(entries)}
    </>
  );
}
