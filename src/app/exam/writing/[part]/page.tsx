import { AddToNotes } from "@/notes/AddToNotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getWritingPrompts } from "@/content/load";
import { WRITING_PARTS, type WritingPart } from "@/content/schema/writing";
import { WritingSession } from "@/writing/WritingSession";
import { templatesFor } from "@/content/templates";
import { TemplateDrawer } from "@/templates/TemplateDrawer";

export function generateStaticParams() {
  return WRITING_PARTS.map((p) => ({ part: String(p.part) }));
}

export default async function WritingPartPage({ params }: PageProps<"/exam/writing/[part]">) {
  const { part } = await params;
  if (part !== "1" && part !== "2") notFound();
  const n = Number(part) as WritingPart;
  const info = WRITING_PARTS[n - 1];
  return (
    <main className="page">
      <Link href="/exam/writing" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Writing
      </Link>
      <LargeTitle eyebrow="Writing" title={info.label} subtitle={`Write at least ${info.minWords} words.`} />
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "writing", href: `/exam/writing/${n}`, label: `Writing · ${info.label}` }} />
      </div>
      <WritingSession part={n} prompts={getWritingPrompts(n)} />
      <TemplateDrawer templates={templatesFor([n === 1 ? "email" : "essay"])} />
    </main>
  );
}
