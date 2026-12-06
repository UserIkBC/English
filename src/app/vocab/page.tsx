import { Suspense } from "react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { VocabHome } from "@/vocab/VocabHome";

export default function VocabPage() {
  return (
    <main className="page">
      <LargeTitle title="Vocabulary" subtitle="Spaced review of Legal English, phrasal verbs, false friends and more." />
      <Suspense>
        <VocabHome />
      </Suspense>
    </main>
  );
}
