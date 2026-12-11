import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getGrammarLesson, getGrammarLessons } from "@/content/grammar";
import { GrammarPractice } from "@/grammar/GrammarPractice";
import styles from "@/study/study.module.css";
import { BackLink } from "@/vocab/BackLink";

export function generateStaticParams() {
  return getGrammarLessons().map((l) => ({ id: l.id }));
}

export default async function GrammarLessonPage({ params }: PageProps<"/grammar/[id]">) {
  const { id } = await params;
  const lesson = getGrammarLesson(id);
  if (!lesson) notFound();
  return (
    <main className="page">
      <BackLink href="/grammar" label="Grammar" />
      <LargeTitle eyebrow={`Grammar · ${lesson.level}`} title={lesson.title} subtitle={lesson.summary} />
      <article className={`${styles.card} ${styles.lesson}`}>
        {lesson.sections.map((s) => (
          <section key={s.heading}>
            <h2 className={styles.h2}>{s.heading}</h2>
            <p>{s.text}</p>
            <ul>
              {s.examples.map((x) => (
                <li key={x} className={styles.example}>
                  {x}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <h2 className={styles.h2}>Watch out</h2>
        <ul>
          {lesson.pitfalls.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </article>
      <GrammarPractice lesson={lesson} />
    </main>
  );
}
