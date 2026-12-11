import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { MistakesOverview } from "@/exam/MistakeReview";

export default function ReviewPage() {
  const types = [
    ...READING_TYPES.map((t) => ({ id: t.id, name: t.name, skill: "Reading" })),
    ...LISTENING_TYPES.map((t) => ({ id: t.id, name: t.name, skill: "Listening" })),
  ];
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle title="Review your mistakes" subtitle="Exercises you got wrong come back here until you get them right twice in a row." />
      <MistakesOverview types={types} />
    </main>
  );
}
