import styles from "./exam.module.css";
import { LETTERS } from "./GappedText";
import { shuffledOrder } from "./SlotPicker";

/**
 * Lista de opciones de respuesta única, mostradas en un orden barajado estable (según `seed`)
 * para que la posición no delate la respuesta. `value`/`onChange` usan el índice ORIGINAL.
 * Tras corregir, marca la correcta y la elegida si es errónea.
 */
export function ChoiceList({
  seed,
  label,
  options,
  value,
  onChange,
  correctIndex,
}: {
  seed: string;
  label: string;
  options: readonly string[];
  value: number | null;
  onChange: (i: number) => void;
  correctIndex?: number;
}) {
  const graded = correctIndex !== undefined;
  const order = shuffledOrder(seed, options.length);
  return (
    <div role="radiogroup" aria-label={label} className={styles.choices}>
      {order.map((i, pos) => {
        const o = options[i];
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
              {LETTERS[pos]}
            </span>
            <span>{o}</span>
          </button>
        );
      })}
    </div>
  );
}
