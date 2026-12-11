"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TOPICS, VOCAB_CATEGORIES } from "@/content/schema/vocab";
import { getVocab } from "@/content/vocabData";
import { GroupedList } from "@/components/ui/GroupedList";
import { SectionLabel } from "@/components/ui/LargeTitle";
import { countDue } from "./deck";
import { itemFromCustom, resolveItems, type VocabItem } from "./items";
import { CATEGORY_LABEL, itemHref, TOPIC_LABEL } from "./labels";
import { practiceHref } from "./practice";
import { useDeck } from "./useDeck";
import ui from "@/components/ui/ui.module.css";
import styles from "./vocab.module.css";

const CATEGORY_ICON = { legal: "scale", "phrasal-verb": "cards", "false-friend": "x", collocation: "notebook", idiom: "info", "linking-formal": "book", "general-c1": "book", confusable: "x", "dependent-preposition": "notebook", "word-formation": "book", "exam-phrase": "mic" } as const;

export function VocabHome() {
  const origin = useSearchParams().get("origin") ?? undefined;
  const { deck, custom, extras, ready } = useDeck();
  const [due, setDue] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    void countDue(Date.now()).then((n) => alive && setDue(n));
    return () => {
      alive = false;
    };
  }, [ready, deck]);

  const items = useMemo(() => resolveItems(deck.map((c) => c.itemId), custom, extras), [deck, custom, extras]);
  const bankCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of getVocab()) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    return m;
  }, []);
  const topicCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of getVocab()) for (const t of e.topics) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  }, []);
  const deckCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of items.values()) m.set(it.category, (m.get(it.category) ?? 0) + 1);
    return m;
  }, [items]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const mine = custom.filter((w) => w.deletedAt == null).map(itemFromCustom);
    const all: Pick<VocabItem, "id" | "term" | "translation" | "category">[] = [...getVocab(), ...mine];
    return all.filter((e) => e.term.toLowerCase().includes(q) || e.translation.toLowerCase().includes(q)).slice(0, 30);
  }, [query, custom]);

  const fromOrigin = origin ? deck.filter((c) => c.origin === origin).map((c) => items.get(c.itemId)).filter((x) => x !== undefined) : [];
  const reviewHref = origin ? `/vocab/review?origin=${encodeURIComponent(origin)}` : "/vocab/review";

  return (
    <>
      <section className={styles.hero} aria-label="Due today">
        <div>
          <span className={styles.dueNumber}>{due ?? "–"}</span>
          <span className={styles.dueLabel}>{due === 1 ? "word" : "words"} due today · {deck.length} in your deck</span>
        </div>
        <Link href={reviewHref} className={`${ui.button} ${ui.primary}`}>
          Review now
        </Link>
      </section>

      {origin && (
        <>
          <SectionLabel>From this story</SectionLabel>
          {fromOrigin.length === 0 ? (
            <p className={styles.muted}>No words from this story in your deck yet.</p>
          ) : (
            <EntryList items={fromOrigin} />
          )}
        </>
      )}

      <input
        type="search"
        className={styles.search}
        placeholder="Search a term or a translation"
        aria-label="Search vocabulary"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim().length >= 2 &&
        (results.length ? <EntryList items={results} /> : <p className={styles.muted}>No matches for “{query.trim()}”.</p>)}

      <SectionLabel>Practice</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/vocab/practice" icon="cards" label="Practice" sub="Pick a type, topic, verb or level and practise freely" />
      </GroupedList>

      <SectionLabel>Categories</SectionLabel>
      <GroupedList>
        {VOCAB_CATEGORIES.map((c) => (
          <GroupedList.Row
            key={c}
            href={c === "legal" ? "/legal" : `/vocab/${c}`}
            icon={CATEGORY_ICON[c]}
            label={CATEGORY_LABEL[c]}
            sub={`${deckCount.get(c) ?? 0} in your deck · ${bankCount.get(c) ?? 0} in the bank`}
          />
        ))}
      </GroupedList>

      <SectionLabel>Browse by topic</SectionLabel>
      <GroupedList>
        {TOPICS.map((t) => (
          <GroupedList.Row key={t} href={practiceHref({ topics: [t] })} icon="book" label={TOPIC_LABEL[t]} sub={`${topicCount.get(t) ?? 0} entries`} />
        ))}
      </GroupedList>

      <SectionLabel>More</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/vocab/mine" icon="notebook" label="Your own words" />
        <GroupedList.Row href="/vocab/reported" icon="info" label="Reported" sub="Errors you have flagged" />
      </GroupedList>
    </>
  );
}

function EntryList({ items }: { items: Pick<VocabItem, "id" | "term" | "translation" | "category">[] }) {
  return (
    <ul className={styles.entries} style={{ marginBottom: 16 }}>
      {items.map((e) => (
        <li key={e.id} className={styles.entry}>
          <Link href={itemHref(e.id)} className={styles.entryText}>
            <span className={styles.entryTerm}>{e.term}</span>
            <span className={styles.entryEs} lang="es">
              {e.translation}
            </span>
          </Link>
          <span className={styles.badge}>{CATEGORY_LABEL[e.category]}</span>
        </li>
      ))}
    </ul>
  );
}
