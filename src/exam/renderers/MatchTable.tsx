import styles from "./exam.module.css";
import { Feedback } from "./Feedback";
import { Split } from "./Split";
import type { ReadingItemOf } from "@/content/schema/reading";

type Item = ReadingItemOf<"r-multi-match">;

export function MatchTable({
  item,
  value,
  onChange,
  perPart,
}: {
  item: Item;
  value: (number | null)[];
  onChange: (v: (number | null)[]) => void;
  perPart?: boolean[];
}) {
  const graded = !!perPart;
  return (
    <Split
      passage={item.texts.map((t) => (
        <section key={t.label} className={styles.card}>
          <h3 className={styles.textTitle}>
            {t.label}
            {t.title ? ` · ${t.title}` : ""}
          </h3>
          <div className={styles.reading}>
            <p>{t.body}</p>
          </div>
        </section>
      ))}
      answers={item.prompts.map((p, i) => (
        <div key={i} className={styles.question}>
          <p className={styles.prompt}>
            {i + 1}. {p.text}
          </p>
          <div role="radiogroup" aria-label={`Enunciado ${i + 1}`} className={styles.segment}>
            {item.texts.map((t, ti) => (
              <button
                key={t.label}
                type="button"
                role="radio"
                aria-checked={value[i] === ti}
                disabled={graded}
                className={[
                  styles.segBtn,
                  graded && ti === p.answer && styles.segRight,
                  graded && ti === value[i] && ti !== p.answer && styles.segWrong,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  const next = [...value];
                  next[i] = ti;
                  onChange(next);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          {perPart && <Feedback ok={perPart[i]} correct={item.texts[p.answer].label} explanation={p.explanation} />}
        </div>
      ))}
    />
  );
}
