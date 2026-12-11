import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import styles from "@/study/study.module.css";
import { AddButton } from "@/vocab/AddButton";
import { BackLink } from "@/vocab/BackLink";
import { phraseGroups, SECTION_LABEL } from "@/vocab/examPhrases";

export default function PhrasesPage() {
  const groups = phraseGroups();
  return (
    <main className="page">
      <BackLink href="/exam" label="Exam" />
      <LargeTitle
        eyebrow="Writing and Speaking"
        title="Useful exam phrases"
        subtitle="Phrases to open, organise, argue and conclude in the email, the essay and Speaking. Add them to your vocabulary to review them, and your feedback will show which ones you used."
      />
      {groups.map((g) => {
        const ids = g.uses.flatMap((u) => u.phrases.map((p) => p.id));
        return (
          <section key={g.section} id={g.section} className={styles.card} aria-label={SECTION_LABEL[g.section]}>
            <h2 className={styles.h2}>{SECTION_LABEL[g.section]}</h2>
            <p>
              <Link className={styles.link} href={`/vocab/practice?ids=${ids.join(",")}`}>
                Practise these {ids.length} phrases
              </Link>
            </p>
            {g.uses.map((u) => (
              <details key={u.use} className={styles.group}>
                <summary>
                  {u.use} ({u.phrases.length})
                </summary>
                <ul className={styles.list}>
                  {u.phrases.map((p) => (
                    <li key={p.id}>
                      <span className={styles.phrase}>{p.term}</span>
                      <span className={styles.badge}>{p.level}</span> — {p.translation}
                      <p className={styles.example}>{p.examples[0]}</p>
                      {p.notes && <p className={styles.why}>{p.notes}</p>}
                      <AddButton itemId={p.id} />
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </section>
        );
      })}
    </main>
  );
}
