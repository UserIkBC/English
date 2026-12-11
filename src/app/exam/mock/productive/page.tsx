import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getSpeakingItems, getWritingPrompts } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { FullMock } from "@/exam/FullMockExam";

export default function ProductiveMockPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Mock exam" title="Writing and Speaking mock" />
      <FullMock
        stages={["writing", "speaking"]}
        reading={[]}
        listening={[]}
        pool={{ prompts: getWritingPrompts(), speaking: SPEAKING_PARTS.filter((p) => p.id !== "warmup").flatMap((p) => getSpeakingItems(p.id)) }}
      />
    </main>
  );
}
