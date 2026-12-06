import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getListeningItems } from "@/content/load";
import { MockSession } from "@/exam/MockSession";

export default function ListeningMockPage() {
  return (
    <main className="page">
      <Link href="/examen" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Examen
      </Link>
      <LargeTitle eyebrow="Simulacro" title="Listening completo" />
      <MockSession kind="listening" items={getListeningItems()} />
    </main>
  );
}
