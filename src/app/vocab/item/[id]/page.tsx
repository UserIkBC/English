import { AddToNotes } from "@/notes/AddToNotes";
import { notFound } from "next/navigation";
import { getVocab, getVocabEntry } from "@/content/load";
import { BackLink } from "@/vocab/BackLink";
import { EntryCard } from "@/vocab/EntryCard";

export function generateStaticParams() {
  return getVocab().map((e) => ({ id: e.id }));
}

export default async function ItemPage({ params }: PageProps<"/vocab/item/[id]">) {
  const entry = getVocabEntry((await params).id);
  if (!entry) notFound();
  const legal = entry.category === "legal";
  return (
    <main className="page">
      <BackLink href={legal ? "/legal" : `/vocab/${entry.category}`} label={legal ? "Legal English" : "Vocabulary"} />
      <EntryCard item={{ ...entry, source: "bank", maxLevel: "use" }} />
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "word", href: `/vocab/item/${entry.id}`, label: entry.term }} />
      </div>
    </main>
  );
}
