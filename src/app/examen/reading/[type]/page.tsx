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

export default async function ReadingTypePage({ params }: PageProps<"/examen/reading/[type]">) {
  const { type } = await params;
  const parsed = readingTypeSchema.safeParse(type);
  if (!parsed.success) notFound();
  const info = READING_TYPES.find((t) => t.id === parsed.data)!;

  return (
    <main className="page">
      <Link href="/examen" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Examen
      </Link>
      <LargeTitle eyebrow="Reading" title={info.nombre} />
      <TypeInfo descripcion={info.descripcion} consejo={info.consejo} />
      <PracticeSession type={parsed.data} items={getReadingItems(parsed.data)} />
    </main>
  );
}
