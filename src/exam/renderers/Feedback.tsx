import { Icon } from "@/components/ui/Icon";
import styles from "./exam.module.css";

export function Feedback({ ok, correct, explanation }: { ok: boolean; correct?: string; explanation: string }) {
  return (
    <div className={styles.feedback}>
      <span className={`${styles.verdict} ${ok ? styles.ok : styles.ko}`}>
        <Icon name={ok ? "ok" : "x"} size={16} />
        {ok ? "Correcto" : "Incorrecto"}
      </span>
      {!ok && correct && <p>Respuesta correcta: {correct}</p>}
      <p>{explanation}</p>
    </div>
  );
}
