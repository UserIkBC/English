import Link from "next/link";
import type { PhraseSection } from "@/content/schema/vocab";
import { examPhrases, phrasesUsed } from "./examPhrases";
import styles from "@/study/study.module.css";

/** Under AI feedback: which useful exam phrases the text uses, or a few to try next time. */
export function PhrasesUsed({ text, section }: { text: string; section?: PhraseSection }) {
  const used = phrasesUsed(text);
  const ideas = used.length ? [] : examPhrases().filter((p) => !section || p.section === section).slice(0, 3);
  return (
    <section aria-label="Useful phrases you used" className={styles.card}>
      <p className={styles.kicker}>Useful phrases you used</p>
      {used.length ? (
        <ul className={styles.chips}>
          {used.map((p) => (
            <li key={p.id} title={p.use}>
              {p.term}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>None yet. Next time try: {ideas.map((p) => `“${p.term}”`).join(", ")}.</p>
      )}
      <p className={styles.muted}>
        <Link className={styles.link} href={`/exam/phrases${section ? `#${section}` : ""}`}>
          See all the useful phrases
        </Link>
      </p>
    </section>
  );
}
