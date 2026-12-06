import { LargeTitle } from "@/components/ui/LargeTitle";
import { VocabHome } from "@/vocab/VocabHome";

export default async function VocabPage({ searchParams }: PageProps<"/vocab">) {
  const sp = await searchParams;
  const origin = typeof sp.origin === "string" ? sp.origin : undefined;
  return (
    <main className="page">
      <LargeTitle title="Vocabulary" subtitle="Spaced review of Legal English, phrasal verbs, false friends and more." />
      <VocabHome origin={origin} />
    </main>
  );
}
