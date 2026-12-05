import { LargeTitle, SectionLabel } from "@/components/ui/LargeTitle";
import { GroupedList } from "@/components/ui/GroupedList";

export default function HoyPage() {
  return (
    <main className="page">
      <LargeTitle title="Buenos días, Iker" subtitle="Un poco cada día. El C1 está más cerca de lo que parece." />
      <SectionLabel>Linguaskill</SectionLabel>
      <GroupedList>
        <GroupedList.Row href="/examen" icon="check" label="Practicar Reading" sub="9 tipos de tarea del examen" />
      </GroupedList>
      <SectionLabel>Próximamente</SectionLabel>
      <GroupedList>
        <GroupedList.Row icon="book" label="Historia del día" />
        <GroupedList.Row icon="cards" label="Repaso de vocabulario" />
        <GroupedList.Row icon="scale" label="Legal English" />
      </GroupedList>
    </main>
  );
}
