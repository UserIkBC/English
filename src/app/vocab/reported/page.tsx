import { LargeTitle } from "@/components/ui/LargeTitle";
import { BackLink } from "@/vocab/BackLink";
import { ReportedList } from "@/vocab/MyWords";

export default function ReportedPage() {
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <LargeTitle title="Reported" subtitle="Errors you have flagged in the vocabulary." />
      <ReportedList />
    </main>
  );
}
