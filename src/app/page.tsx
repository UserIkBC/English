import { GroupedList } from "@/components/ui/GroupedList";
import { getStories } from "@/content/load";
import { TodayHeader } from "@/home/TodayHeader";
import { ExamCard } from "@/home/ExamCard";
import { StudyPlanPanel } from "@/exam/StudyPlanPanel";
import { StoryOfTheDay } from "@/home/StoryOfTheDay";
import { VocabRow } from "@/home/VocabRow";
import styles from "@/home/home.module.css";

export default function TodayPage() {
  const stories = getStories().map(({ id, title, level, theme, summary, minutes, cover }) => ({ id, title, level, theme, summary, minutes, scene: cover.scene }));
  return (
    <main className="page">
      <TodayHeader />
      <div className={styles.grid}>
        <StoryOfTheDay stories={stories} />
        <div className={styles.side}>
          <StudyPlanPanel compact />
          <ExamCard />
          <GroupedList>
            <GroupedList.Row href="/exam" icon="check" label="Practise exam" sub="Reading and Listening" />
            <GroupedList.Row href="/read" icon="book" label="Read" sub={`${stories.length} stories with key expressions`} />
            <VocabRow />
          </GroupedList>
        </div>
      </div>
    </main>
  );
}
