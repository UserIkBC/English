import { AddToNotes } from "@/notes/AddToNotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { LISTENING_TYPES, listeningTypeSchema } from "@/content/schema/listening";
import { getListeningItems } from "@/content/load";
import { PracticeSession } from "@/exam/PracticeSession";
import { TypeInfo } from "@/exam/TypeInfo";

export function generateStaticParams() {
  return LISTENING_TYPES.map((t) => ({ type: t.id }));
}

export default async function ListeningTypePage({ params }: PageProps<"/exam/listening/[type]">) {
  const { type } = await params;
  const parsed = listeningTypeSchema.safeParse(type);
  if (!parsed.success) notFound();
  const info = LISTENING_TYPES.find((t) => t.id === parsed.data)!;

  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Listening" title={info.name} />
      <TypeInfo description={info.description} tip={info.tip} />
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "exercise", href: `/exam/listening/${info.id}`, label: `Listening · ${info.name}` }} />
      </div>
      <PracticeSession type={parsed.data} items={getListeningItems(parsed.data)} />
    </main>
  );
}
