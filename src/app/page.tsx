import { GroupedList } from "@/components/ui/GroupedList";
import { getStories } from "@/content/load";
import { TodayHeader } from "@/home/TodayHeader";
import { ExamCard } from "@/home/ExamCard";
import { StoryOfTheDay } from "@/home/StoryOfTheDay";
import styles from "@/home/home.module.css";

export default function HoyPage() {
  const stories = getStories().map(({ id, title, level, theme, summary, minutes, cover }) => ({ id, title, level, theme, summary, minutes, scene: cover.scene }));
  return (
    <main className="page">
      <TodayHeader />
      <div className={styles.grid}>
        <StoryOfTheDay stories={stories} />
        <div className={styles.side}>
          <ExamCard />
          <GroupedList>
            <GroupedList.Row href="/examen" icon="check" label="Practicar examen" sub="Reading y Listening" />
            <GroupedList.Row href="/leer" icon="book" label="Leer" sub={`${stories.length} historias con expresiones clave`} />
            <GroupedList.Row href="/vocab" icon="cards" label="Repaso de vocabulario" detail="Próximamente" />
          </GroupedList>
        </div>
      </div>
    </main>
  );
}
