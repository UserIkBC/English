import { Suspense } from "react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { BackLink } from "@/vocab/BackLink";
import { PracticeFromParams } from "@/vocab/PracticeFromParams";

export default function PracticePage() {
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <LargeTitle title="Practice" subtitle="Choose what to practise. It does not change your review schedule." />
      <Suspense>
        <PracticeFromParams />
      </Suspense>
    </main>
  );
}
