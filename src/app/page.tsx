import { GroupedList } from "@/components/ui/GroupedList";
import { LighthouseCover } from "@/components/LighthouseCover";
import { TodayHeader } from "@/home/TodayHeader";
import { ExamCard } from "@/home/ExamCard";
import styles from "@/home/home.module.css";

export default function HoyPage() {
  return (
    <main className="page">
      <TodayHeader name="Iker" />
      <div className={styles.grid}>
        <article className={`${styles.card} ${styles.story}`}>
          <div className={styles.cover}>
            <LighthouseCover />
            <span className={styles.badge}>Próximamente</span>
          </div>
          <div className={styles.storyText}>
            <p className={styles.kicker}>Historia del día · 10 min</p>
            <h2 className={styles.storyTitle}>The lighthouse keeper who never left</h2>
            <p className={styles.small}>Sobre el deber, la soledad y el precio de una promesa. Las historias llegan en una próxima fase.</p>
          </div>
        </article>
        <div className={styles.side}>
          <ExamCard />
          <GroupedList>
            <GroupedList.Row href="/examen" icon="check" label="Practicar examen" sub="9 tipos de tarea de Reading" />
            <GroupedList.Row href="/vocab" icon="cards" label="Repaso de vocabulario" detail="Próximamente" />
            <GroupedList.Row href="/legal" icon="scale" label="Legal English" detail="Próximamente" />
          </GroupedList>
        </div>
      </div>
    </main>
  );
}
