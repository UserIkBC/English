import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { ExamProgressPanel } from "@/exam/ProgressView";
import { ResultsHistory } from "@/exam/ResultsHistory";

export default function ProgressPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Linguaskill General" title="Your progress" subtitle="Your estimated score over time, your accuracy in each task type and what to practise next." />
      <ExamProgressPanel />
      <ResultsHistory />
    </main>
  );
}
