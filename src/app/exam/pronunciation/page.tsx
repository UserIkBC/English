import manifest from "../../../../content/listening/audio-manifest.json";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { audioUrls, type AudioManifest } from "@/content/audio";
import { getPronunciationItems, pronunciationClips } from "@/content/pronunciation";
import { PronunciationHome } from "@/pronunciation/PronunciationPractice";
import { BackLink } from "@/vocab/BackLink";

export default function PronunciationPage() {
  const items = getPronunciationItems().map((it) => ({ ...it, src: audioUrls(pronunciationClips(it), manifest as AudioManifest)[0] }));
  return (
    <main className="page">
      <BackLink href="/exam" label="Exam" />
      <LargeTitle
        eyebrow="Speaking"
        title="Pronunciation"
        subtitle="Listen to a sentence, record yourself repeating it and the AI tells you which sounds to fix. The sentences practise the sounds Spanish speakers find hardest."
      />
      <PronunciationHome items={items} />
    </main>
  );
}
