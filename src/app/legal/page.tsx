import { getVocab } from "@/content/load";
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
      <CategoryView category="legal" entries={entries} grouped />
    </main>
  );
}
