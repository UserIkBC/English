import Link from "next/link";
import { GroupedList } from "@/components/ui/GroupedList";
import { LargeTitle, SectionLabel } from "@/components/ui/LargeTitle";
import { WRITING_PARTS } from "@/content/schema/writing";
import { WritingHistory } from "@/writing/WritingHome";

export default function WritingPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Linguaskill General" title="Writing" subtitle="Two tasks, 55 minutes in the exam. Part 2 is worth 75% of the Writing score." />
      <SectionLabel>Start</SectionLabel>
      <GroupedList>
        {WRITING_PARTS.map((p) => (
          <GroupedList.Row key={p.part} href={`/exam/writing/${p.part}`} icon="notebook" label={p.label} sub={`At least ${p.minWords} words · about ${p.minutes} min`} />
        ))}
      </GroupedList>
      <SectionLabel>Your writings</SectionLabel>
      <WritingHistory />
    </main>
  );
}
