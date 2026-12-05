import styles from "./exam.module.css";
import { LETTERS } from "./GappedText";

/** Lista de opciones de respuesta única. Tras corregir, marca la correcta y la elegida si es errónea. */
export function ChoiceList({
  label,
  options,
  value,
  onChange,
  correctIndex,
}: {
  label: string;
  options: readonly string[];
  value: number | null;
  onChange: (i: number) => void;
  correctIndex?: number;
}) {
  const graded = correctIndex !== undefined;
  return (
    <div role="radiogroup" aria-label={label} className={styles.choices}>
      {options.map((o, i) => {
        const cls = [
          styles.choice,
          graded && i === correctIndex && styles.choiceRight,
          graded && i === value && i !== correctIndex && styles.choiceWrong,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={o}
            disabled={graded}
            className={cls}
            onClick={() => onChange(i)}
          >
            <span className={styles.letter} aria-hidden="true">
              {LETTERS[i]}
            </span>
            <span>{o}</span>
          </button>
        );
      })}
    </div>
  );
}
