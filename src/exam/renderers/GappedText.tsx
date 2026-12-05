import { Fragment } from "react";
import styles from "./exam.module.css";

export const LETTERS = "ABCDEFGH";

/** Divide el texto en párrafos (línea en blanco) y sustituye cada {{n}} por renderGap(n). */
export function GappedText({ text, renderGap }: { text: string; renderGap: (n: number) => React.ReactNode }) {
  const paragraphs = text.split(/\n\s*\n/);
  return (
    <div className={styles.reading}>
      {paragraphs.map((p, pi) => (
        <p key={pi}>
          {p.split(/(\{\{\d+\}\})/g).map((chunk, ci) => {
            const m = chunk.match(/^\{\{(\d+)\}\}$/);
            return <Fragment key={ci}>{m ? renderGap(Number(m[1])) : chunk}</Fragment>;
          })}
        </p>
      ))}
    </div>
  );
}

export function GapMarker({ n }: { n: number }) {
  return (
    <span className={styles.gap} aria-label={`Hueco ${n}`}>
      {n}
    </span>
  );
}
