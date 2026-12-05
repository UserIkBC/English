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

export default async function ListeningTypePage({ params }: PageProps<"/examen/listening/[type]">) {
  const { type } = await params;
  const parsed = listeningTypeSchema.safeParse(type);
  if (!parsed.success) notFound();
  const info = LISTENING_TYPES.find((t) => t.id === parsed.data)!;

  return (
    <main className="page">
      <Link href="/examen" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Examen
      </Link>
      <LargeTitle eyebrow="Listening" title={info.nombre} />
      <TypeInfo descripcion={info.descripcion} consejo={info.consejo} />
      <PracticeSession type={parsed.data} items={getListeningItems(parsed.data)} />
    </main>
  );
}
