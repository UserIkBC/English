import { AddToNotes } from "@/notes/AddToNotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getSpeakingItems, getSpeakingVocab } from "@/content/load";
import { SPEAKING_MODELS } from "@/content/schema/speakingModels";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { SpeakingPart } from "@/speaking/SpeakingPart";
import { templatesFor } from "@/content/templates";
import { TemplateDrawer } from "@/templates/TemplateDrawer";

export function generateStaticParams() {
  return SPEAKING_PARTS.map((p) => ({ part: p.id }));
}

export default async function SpeakingPartPage({ params }: PageProps<"/exam/speaking/[part]">) {
  const { part } = await params;
  const info = SPEAKING_PARTS.find((p) => p.id === part);
  if (!info) notFound();
  return (
    <main className="page">
      <Link href="/exam/speaking" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Speaking
      </Link>
      <LargeTitle eyebrow="Speaking" title={info.label} />
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "speaking", href: `/exam/speaking/${info.id}`, label: `Speaking · ${info.label}` }} />
      </div>
      <SpeakingPart
        part={info}
        items={getSpeakingItems(info.id)}
        vocab={Object.fromEntries([...new Set(getSpeakingItems(info.id).map((i) => i.topic))].map((t) => [t, getSpeakingVocab(t)]))}
        model={SPEAKING_MODELS[info.id]}
      />
      <TemplateDrawer templates={templatesFor([info.id, "speaking"])} />
    </main>
  );
}
