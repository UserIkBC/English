import type { ReactNode } from "react";
import styles from "./exam.module.css";

/** Texto a la izquierda y respuestas a la derecha en pantallas anchas; apilados en el móvil. */
export function Split({ passage, answers }: { passage: ReactNode; answers?: ReactNode }) {
  const solo = !answers;
  return (
    <div data-layout="split" className={solo ? `${styles.split} ${styles.splitSolo}` : styles.split}>
      <div data-pane="passage" className={styles.passage}>
        {passage}
      </div>
      {!solo && (
        <div data-pane="answers" className={styles.answers}>
          {answers}
        </div>
      )}
    </div>
  );
}
