import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getListeningItems, getReadingItems, getSpeakingItems, getWritingPrompts } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { FullMock } from "@/exam/FullMockExam";

export default function FullMockPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Mock exam" title="Full exam: all four skills" />
      <FullMock
        reading={getReadingItems()}
        listening={getListeningItems()}
        pool={{ prompts: getWritingPrompts(), speaking: SPEAKING_PARTS.filter((p) => p.id !== "warmup").flatMap((p) => getSpeakingItems(p.id)) }}
      />
    </main>
  );
}
