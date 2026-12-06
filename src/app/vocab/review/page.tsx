import Link from "next/link";
import { LEGAL_AREAS, VOCAB_CATEGORIES, type LegalArea, type VocabCategory } from "@/content/schema/vocab";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { ReviewSession } from "@/vocab/ReviewSession";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function ReviewPage({ searchParams }: PageProps<"/vocab/review">) {
  const sp = await searchParams;
  const c = one(sp.category);
  const a = one(sp.area);
  const category = (VOCAB_CATEGORIES as readonly string[]).includes(c ?? "") ? (c as VocabCategory) : undefined;
  const legalArea = (LEGAL_AREAS as readonly string[]).includes(a ?? "") ? (a as LegalArea) : undefined;
  return (
    <main className="page">
      <Link href="/vocab" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Vocabulary
      </Link>
      <LargeTitle title="Review" />
      <ReviewSession filter={{ category, legalArea, origin: one(sp.origin) }} />
    </main>
  );
}
