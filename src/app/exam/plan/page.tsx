import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { StudyPlanPanel } from "@/exam/StudyPlanPanel";

export default function PlanPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle title="Study plan" subtitle="Each day's tasks come from your exam date, your weak points, your mistakes and the words due for review." />
      <StudyPlanPanel />
    </main>
  );
}
