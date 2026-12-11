import { LargeTitle } from "@/components/ui/LargeTitle";
import { getGrammarLessons } from "@/content/grammar";
import { GrammarIndex } from "@/grammar/GrammarPractice";
import { BackLink } from "@/vocab/BackLink";

export default function GrammarPage() {
  const lessons = getGrammarLessons().map((l) => ({ id: l.id, title: l.title, level: l.level, count: l.exercises.length }));
  return (
    <main className="page">
      <BackLink href="/exam" label="Exam" />
      <LargeTitle eyebrow="C1 and C2" title="Grammar" subtitle="Short lessons on the grammar that the gap-fill tasks test and that raises your Writing and Speaking score, each with practice." />
      <GrammarIndex lessons={lessons} />
    </main>
  );
}
