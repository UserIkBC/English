import { LargeTitle } from "@/components/ui/LargeTitle";
import { getStories } from "@/content/load";
import { StoryList } from "@/stories/StoryList";

export default function LeerPage() {
  const stories = getStories().map(({ id, title, level, theme, summary, minutes, cover }) => ({ id, title, level, theme, summary, minutes, scene: cover.scene }));
  return (
    <main className="page">
      <LargeTitle
        title="Leer"
        subtitle={`${stories.length} historias en inglés nativo, sin adaptar. Toca las expresiones subrayadas para ver su significado.`}
      />
      <StoryList stories={stories} />
    </main>
  );
}
