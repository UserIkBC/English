import styles from "./exam.module.css";
import { GappedText } from "./GappedText";

export function OpenGapText({
  text,
  value,
  onChange,
  disabled,
}: {
  text: string;
  value: string[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <GappedText
      text={text}
      renderGap={(n) => (
        <input
          className={styles.gapInput}
          aria-label={`Hueco ${n}`}
          placeholder={String(n)}
          value={value[n - 1] ?? ""}
          disabled={disabled}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="next"
          onChange={(e) => {
            const next = [...value];
            next[n - 1] = e.target.value;
            onChange(next);
          }}
        />
      )}
    />
  );
}
