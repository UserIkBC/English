import Link from "next/link";
import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { getListeningItems, getReadingItems } from "@/content/load";
import { MistakeReview } from "@/exam/MistakeReview";

const TYPES = [...READING_TYPES, ...LISTENING_TYPES];

export function generateStaticParams() {
  return TYPES.map((t) => ({ type: t.id }));
}

export default async function ReviewTypePage({ params }: PageProps<"/exam/review/[type]">) {
  const { type } = await params;
  const r = READING_TYPES.find((t) => t.id === type);
  const l = LISTENING_TYPES.find((t) => t.id === type);
  const info = r ?? l;
  if (!info) notFound();
  const reading = !!r;
  const items = r ? getReadingItems(r.id) : getListeningItems(l!.id);
  return (
    <main className="page">
      <Link href="/exam/review" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Your mistakes
      </Link>
      <LargeTitle eyebrow={`Review · ${reading ? "Reading" : "Listening"}`} title={info.name} />
      <MistakeReview type={info.id} items={items} />
    </main>
  );
}
