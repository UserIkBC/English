import { notFound } from "next/navigation";
import { VOCAB_CATEGORIES, type VocabCategory } from "@/content/schema/vocab";
import { getVocab } from "@/content/load";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { BackLink } from "@/vocab/BackLink";
import { CategoryView } from "@/vocab/CategoryView";
import { CATEGORY_LABEL } from "@/vocab/labels";

export function generateStaticParams() {
  return VOCAB_CATEGORIES.map((category) => ({ category }));
}

export default async function CategoryPage({ params }: PageProps<"/vocab/[category]">) {
  const { category } = await params;
  if (!(VOCAB_CATEGORIES as readonly string[]).includes(category)) notFound();
  const cat = category as VocabCategory;
  const entries = getVocab()
    .filter((e) => e.category === cat)
    .map(({ id, term, translation, level, legalArea }) => ({ id, term, translation, level, legalArea }));
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <LargeTitle title={CATEGORY_LABEL[cat]} subtitle={`${entries.length} entries in the bank`} />
      <CategoryView category={cat} entries={entries} grouped={cat === "legal"} />
    </main>
  );
}
