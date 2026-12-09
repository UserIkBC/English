import { getLegalPractice, getVocab } from "@/content/load";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { GroupedList } from "@/components/ui/GroupedList";
import { SectionLabel } from "@/components/ui/LargeTitle";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { CategoryView } from "@/vocab/CategoryView";

export default function LegalPage() {
  const entries = getVocab()
    .filter((e) => e.category === "legal")
    .map(({ id, term, translation, level, legalArea }) => ({ id, term, translation, level, legalArea }));
  return (
    <main className="page">
      <LargeTitle
        title="Legal English"
        subtitle={`${entries.length} terms for M&A, contracts, company law, finance, litigation and insolvency, each with its Spanish law equivalent.`}
      />
      <SectionLabel>Legal reading and listening</SectionLabel>
      <GroupedList>
        {[...READING_TYPES, ...LISTENING_TYPES]
          .map((t) => ({ t, n: getLegalPractice(t.id).length }))
          .filter(({ n }) => n > 0)
          .map(({ t, n }) => (
            <GroupedList.Row key={t.id} href={`/legal/practice/${t.id}`} icon={t.id.startsWith("r-") ? "book" : "mic"} label={`${t.id.startsWith("r-") ? "Reading" : "Listening"} · ${t.name}`} sub={`${n} legal texts in exam format`} />
          ))}
      </GroupedList>
      <SectionLabel>Terms</SectionLabel>
      <CategoryView category="legal" entries={entries} grouped />
    </main>
  );
}
