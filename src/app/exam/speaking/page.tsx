import Link from "next/link";
import { GroupedList } from "@/components/ui/GroupedList";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { getSpeakingItems } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";

export default function SpeakingPage() {
  return (
    <main className="page">
      <Link href="/exam" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Exam
      </Link>
      <LargeTitle
        eyebrow="Linguaskill General"
        title="Speaking"
        subtitle="About 16 minutes on a computer with headphones and a microphone: an unmarked warm-up and four parts. Prepare every task type so nothing takes you by surprise."
      />
      <GroupedList>
        {SPEAKING_PARTS.map((p) => (
          <GroupedList.Row key={p.id} href={`/exam/speaking/${p.id}`} icon="mic" label={p.label} sub={p.timing === "Not published" ? `${getSpeakingItems(p.id).length} tasks` : `${getSpeakingItems(p.id).length} tasks · ${p.timing}`} />
        ))}
      </GroupedList>
    </main>
  );
}
