import { LargeTitle, SectionLabel } from "@/components/ui/LargeTitle";
import { GroupedList } from "@/components/ui/GroupedList";
import { READING_TYPES, type ReadingType } from "@/content/schema/reading";
import { getListeningItems, getReadingItems, getSpeakingItems } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { ReadingTypeList } from "@/exam/ReadingTypeList";
import { MockRow } from "@/exam/MockRow";
import { WRITING_PARTS } from "@/content/schema/writing";

export default function ExamPage() {
  const counts = Object.fromEntries(
    READING_TYPES.map((t) => [t.id, getReadingItems(t.id).filter((i) => !i.reserved).length]),
  ) as Record<ReadingType, number>;
  const listeningCounts = Object.fromEntries(
    LISTENING_TYPES.map((t) => [t.id, getListeningItems(t.id).filter((i) => !i.reserved).length]),
  );

  return (
    <main className="page">
      <LargeTitle eyebrow="Linguaskill General" title="Exam" subtitle="Target: C1 (180-199) and, ideally, close to C2 (200-210)." />
      <SectionLabel>Progress</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/exam/plan" icon="check" label="Study plan" sub="What to do today, up to your exam date" />
        <GroupedList.Row href="/exam/progress" icon="chart" label="Your progress" sub="Estimated score over time, accuracy by task type and what to practise" />
        <GroupedList.Row href="/exam/errors" icon="notebook" label="Your frequent mistakes" sub="Mistakes from your marked writings and recordings, with practice" />
        <GroupedList.Row href="/exam/review" icon="chart" label="Review your mistakes" sub="The exercises you got wrong, until you get them right twice in a row" />
      </GroupedList>
      <SectionLabel>Study tools</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/templates" icon="notebook" label="Templates" sub="Ready-made C2 structures for the email, the essay and every Speaking part" />
        <GroupedList.Row href="/grammar" icon="book" label="Grammar C1–C2" sub="Short lessons with practice: inversion, conditionals, clefts, passives…" />
        <GroupedList.Row href="/exam/phrases" icon="mic" label="Useful exam phrases" sub="For the email, the essay and Speaking, with review" />
        <GroupedList.Row href="/exam/pronunciation" icon="mic" label="Pronunciation" sub="Listen, repeat and get AI feedback on the sounds to fix" />
      </GroupedList>
      <SectionLabel>Mock exams</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/exam/full" icon="check" label="Full mock exam" sub="Reading, Listening, Writing and Speaking in one sitting, with an overall score" />
        <GroupedList.Row href="/exam/mock/productive" icon="mic" label="Writing and Speaking mock" sub="An email, an essay and four Speaking tasks under exam timing, marked by AI" />
        <MockRow />
        <MockRow kind="listening" />
      </GroupedList>
      <SectionLabel>Reading</SectionLabel>
      <ReadingTypeList counts={counts} />
      <SectionLabel>Listening</SectionLabel>
      <ReadingTypeList counts={listeningCounts} kind="listening" />
      <SectionLabel>Writing</SectionLabel>
      <GroupedList>
        {WRITING_PARTS.map((p) => (
          <GroupedList.Row key={p.part} href={`/exam/writing/${p.part}`} icon="notebook" label={p.label} sub={`At least ${p.minWords} words · AI feedback`} />
        ))}
        <GroupedList.Row href="/exam/writing" label="Your writings" sub="History and feedback" />
      </GroupedList>
      <SectionLabel>Speaking</SectionLabel>
      <GroupedList>
        {SPEAKING_PARTS.map((p) => (
          <GroupedList.Row key={p.id} href={`/exam/speaking/${p.id}`} icon="mic" label={p.label} sub={`${getSpeakingItems(p.id).length} tasks to prepare`} />
        ))}
      </GroupedList>
    </main>
  );
}
