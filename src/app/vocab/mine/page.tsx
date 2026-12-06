import { LargeTitle } from "@/components/ui/LargeTitle";
import { BackLink } from "@/vocab/BackLink";
import { MyWords } from "@/vocab/MyWords";

export default function MinePage() {
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <LargeTitle title="Your own words" subtitle="Words you meet elsewhere. They go straight into your deck." />
      <MyWords />
    </main>
  );
}
