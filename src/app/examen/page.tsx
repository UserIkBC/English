import { LargeTitle, SectionLabel } from "@/components/ui/LargeTitle";
import { GroupedList } from "@/components/ui/GroupedList";
import { READING_TYPES, type ReadingType } from "@/content/schema/reading";
import { getReadingItems } from "@/content/load";
import { ReadingTypeList } from "@/exam/ReadingTypeList";

export default function ExamenPage() {
  const counts = Object.fromEntries(
    READING_TYPES.map((t) => [t.id, getReadingItems(t.id).filter((i) => !i.reserved).length]),
  ) as Record<ReadingType, number>;

  return (
    <main className="page">
      <LargeTitle eyebrow="Linguaskill General" title="Examen" subtitle="Objetivo: C1, 180 puntos o más." />
      <SectionLabel>Reading</SectionLabel>
      <ReadingTypeList counts={counts} />
      <SectionLabel>Listening</SectionLabel>
      <GroupedList>
        <GroupedList.Row label="Listening" sub="Próximamente" />
        <GroupedList.Row label="Simulacros" sub="Próximamente" />
      </GroupedList>
    </main>
  );
}
