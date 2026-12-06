import { LargeTitle, SectionLabel } from "@/components/ui/LargeTitle";
import { GroupedList } from "@/components/ui/GroupedList";
import { READING_TYPES, type ReadingType } from "@/content/schema/reading";
import { getListeningItems, getReadingItems } from "@/content/load";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { ReadingTypeList } from "@/exam/ReadingTypeList";
import { MockRow } from "@/exam/MockRow";

export default function ExamenPage() {
  const counts = Object.fromEntries(
    READING_TYPES.map((t) => [t.id, getReadingItems(t.id).filter((i) => !i.reserved).length]),
  ) as Record<ReadingType, number>;
  const listeningCounts = Object.fromEntries(
    LISTENING_TYPES.map((t) => [t.id, getListeningItems(t.id).filter((i) => !i.reserved).length]),
  );

  return (
    <main className="page">
      <LargeTitle eyebrow="Linguaskill General" title="Examen" subtitle="Objetivo: C1 (180-199), y si puede ser, cerca del C2 (200-210)." />
      <SectionLabel>Simulacros</SectionLabel>
      <GroupedList>
        <MockRow />
        <MockRow kind="listening" />
      </GroupedList>
      <SectionLabel>Reading</SectionLabel>
      <ReadingTypeList counts={counts} />
      <SectionLabel>Listening</SectionLabel>
      <ReadingTypeList counts={listeningCounts} kind="listening" />
    </main>
  );
}
