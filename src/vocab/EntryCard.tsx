"use client";

import Link from "next/link";
import { VOCAB_LIMITS } from "@/server/syncSchema";
import { useState } from "react";
import { phrasalParts } from "@/content/schema/vocab";
import { getVocabEntry } from "@/content/vocabData";
import { Button } from "@/components/ui/Button";
import { reportError } from "./deck";
import { AddButton } from "./AddButton";
import { deleteExtraExample } from "./extraExamples";
import { MoreExamples } from "./MoreExamples";
import type { VocabItem } from "./items";
import { CATEGORY_LABEL, LEGAL_AREA_LABEL, LEVEL_LABEL, itemHref } from "./labels";
import { practiceHref } from "./practice";
import { useDeck } from "./useDeck";
import styles from "./vocab.module.css";

export function EntryCard({ item }: { item: VocabItem }) {
  const { deck, extras } = useDeck();
  const saved = extras.filter((e) => e.itemId === item.id);
  const card = deck.find((c) => c.itemId === item.id);
  const confusables = (item.confusables ?? []).map((id) => getVocabEntry(id)).filter((e) => e !== undefined);

  return (
    <article className={styles.card}>
      <p className={styles.label} style={{ marginTop: 0 }}>
        {CATEGORY_LABEL[item.category]}
        {item.legalArea && ` · ${LEGAL_AREA_LABEL[item.legalArea]}`} · {item.level}
        {card && ` · ${LEVEL_LABEL[card.progress.level]}`}
      </p>
      <h1 className={styles.term}>{item.term}</h1>
      <p className={styles.es} lang="es">
        {item.translation}
      </p>
      {item.definition && <p className={styles.def}>{item.definition}</p>}

      {(item.examples.length > 0 || saved.length > 0) && <p className={styles.label}>Examples</p>}
      {item.examples.map((x) => (
        <p key={x} className={styles.example}>
          {x}
        </p>
      ))}
      {saved.length > 0 && (
        <ul className={styles.aiExamples}>
          {saved.map((e) => (
            <li key={e.uid}>
              <span className={styles.example}>{e.sentence}</span>
              <button type="button" className={styles.linkButton} onClick={() => void deleteExtraExample(e.uid)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {item.source === "bank" && <MoreExamples itemId={item.id} />}

      {item.misuse && (
        <>
          <p className={styles.label}>Common mistake</p>
          <p className={styles.wrong}>{item.misuse.sentence}</p>
          <p className={styles.muted}>{item.misuse.why}</p>
        </>
      )}

      {item.notes && (
        <>
          <p className={styles.label}>Notes</p>
          <p>{item.notes}</p>
        </>
      )}

      {item.spanishLaw && (
        <>
          <p className={styles.label}>In Spanish law</p>
          <p className={styles.law} lang="es">
            {item.spanishLaw}
          </p>
        </>
      )}

      {confusables.length > 0 && (
        <>
          <p className={styles.label}>Don&apos;t confuse with</p>
          <p>
            {confusables.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ", "}
                <Link href={itemHref(c.id)}>{c.term}</Link>
              </span>
            ))}
          </p>
        </>
      )}

      <div className={styles.actions}>
        <AddButton itemId={item.id} origin={item.source === "mine" ? "mine" : "bank"} />
        {item.category === "phrasal-verb" && item.source === "bank" && (
          <Link href={practiceHref({ categories: ["phrasal-verb"], verb: phrasalParts(item.term).verb })} className={styles.linkButton}>
            Practise all with <em>{phrasalParts(item.term).verb}</em>
          </Link>
        )}
      </div>
      <ReportError itemId={item.id} />
    </article>
  );
}

function ReportError({ itemId }: { itemId: string }) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p className={`${styles.muted} ${styles.report}`}>Thanks — report saved. You can see it under Vocabulary › Reported.</p>;
  if (!open)
    return (
      <div className={styles.report}>
        <button type="button" className={styles.linkButton} onClick={() => setOpen(true)}>
          Report an error
        </button>
      </div>
    );
  return (
    <form
      className={styles.report}
      onSubmit={async (e) => {
        e.preventDefault();
        await reportError(itemId, comment.trim());
        setSent(true);
      }}
    >
      <label className={styles.field}>
        What is wrong? (optional)
        <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={VOCAB_LIMITS.comment} />
      </label>
      <div className={styles.actions} style={{ marginTop: 8 }}>
        <Button type="submit" variant="primary">
          Send report
        </Button>
        <Button onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
