import { AddToNotes } from "@/notes/AddToNotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { READING_TYPES, readingTypeSchema } from "@/content/schema/reading";
import { getReadingItems } from "@/content/load";
import { PracticeSession } from "@/exam/PracticeSession";
import { TypeInfo } from "@/exam/TypeInfo";

export function generateStaticParams() {
  return READING_TYPES.map((t) => ({ type: t.id }));
}

export default async function ReadingTypePage({ params }: PageProps<"/exam/reading/[type]">) {
  const { type } = await params;
  const parsed = readingTypeSchema.safeParse(type);
  if (!parsed.success) notFound();
  const info = READING_TYPES.find((t) => t.id === parsed.data)!;

  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Reading" title={info.name} />
      <TypeInfo description={info.description} tip={info.tip} />
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "exercise", href: `/exam/reading/${info.id}`, label: `Reading · ${info.name}` }} />
      </div>
      <PracticeSession type={parsed.data} items={getReadingItems(parsed.data)} />
    </main>
  );
}
