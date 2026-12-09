import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { getLegalPractice } from "@/content/load";
import { PracticeSession } from "@/exam/PracticeSession";
import { TypeInfo } from "@/exam/TypeInfo";

const TYPES = [...READING_TYPES, ...LISTENING_TYPES];

export function generateStaticParams() {
  return TYPES.filter((t) => getLegalPractice(t.id).length > 0).map((t) => ({ type: t.id }));
}

export default async function LegalPracticePage({ params }: PageProps<"/legal/practice/[type]">) {
  const { type } = await params;
  const info = TYPES.find((t) => t.id === type);
  const items = info ? getLegalPractice(info.id) : [];
  if (!info || !items.length) notFound();
  const skill = info.id.startsWith("r-") ? "Reading" : "Listening";
  return (
    <main className="page">
      <Link href="/legal" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Legal English
      </Link>
      <LargeTitle eyebrow={`Legal English · ${skill}`} title={info.name} />
      <TypeInfo description={info.description} tip={info.tip} />
      <PracticeSession type={info.id} items={items} />
    </main>
  );
}
