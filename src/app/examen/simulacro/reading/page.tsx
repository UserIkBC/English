import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getReadingItems } from "@/content/load";
import { MockSession } from "@/exam/MockSession";

export default function ReadingMockPage() {
  return (
    <main className="page">
      <Link href="/examen" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Examen
      </Link>
      <LargeTitle eyebrow="Simulacro" title="Reading completo" />
      <MockSession items={getReadingItems()} />
    </main>
  );
}
