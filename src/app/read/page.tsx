import { LargeTitle } from "@/components/ui/LargeTitle";
import { getStories } from "@/content/load";
import { StoryList } from "@/stories/StoryList";

export default function ReadPage() {
  const stories = getStories().map(({ id, title, level, theme, summary, minutes, cover }) => ({ id, title, level, theme, summary, minutes, scene: cover.scene }));
  return (
    <main className="page">
      <LargeTitle
        title="Read"
        subtitle={`${stories.length} stories in authentic, unadapted English. Tap an underlined expression to see what it means.`}
      />
      <StoryList stories={stories} />
    </main>
  );
}
