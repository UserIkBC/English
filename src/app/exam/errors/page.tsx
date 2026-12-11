import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { MyErrorsView } from "@/exam/MyErrorsView";

export default function ErrorsPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Writing and Speaking" title="Your frequent mistakes" subtitle="Every mistake the AI found in your writings and recordings, how often you repeat it, and practice with your own sentences." />
      <MyErrorsView />
    </main>
  );
}
