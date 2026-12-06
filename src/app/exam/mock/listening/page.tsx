import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getListeningItems } from "@/content/load";
import { MockSession } from "@/exam/MockSession";

export default function ListeningMockPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle eyebrow="Mock exam" title="Full Listening" />
      <MockSession kind="listening" items={getListeningItems()} />
    </main>
  );
}
