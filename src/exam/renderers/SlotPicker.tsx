"use client";

import { useState } from "react";
import styles from "./exam.module.css";
import { GappedText, LETTERS } from "./GappedText";
import { Button } from "@/components/ui/Button";

/** Permutación estable de 0..n-1 a partir de una semilla (para que el orden de opciones no delate la respuesta). */
export function shuffledOrder(seed: string, n: number): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((v, i) => v === i) && n > 1) order.push(order.shift()!);
  return order;
}

/**
 * Huecos en un texto que se rellenan tocando primero el hueco y después una opción.
 * value[i] es el índice ORIGINAL de la opción asignada al hueco i+1.
 */
export function SlotPicker({
  seed,
  text,
  options,
  value,
  onChange,
  disabled,
  renderAfterGap,
}: {
  seed: string;
  text: string;
  options: readonly string[];
  value: (number | null)[];
  onChange: (v: (number | null)[]) => void;
  disabled?: boolean;
  renderAfterGap?: (n: number) => React.ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const order = shuffledOrder(seed, options.length);
  const letterOf = (orig: number) => LETTERS[order.indexOf(orig)];

  const assign = (orig: number) => {
    if (active === null || disabled) return;
    const usedElsewhere = value.some((v, i) => v === orig && i !== active - 1);
    if (usedElsewhere) return;
    const next = [...value];
    next[active - 1] = orig;
    onChange(next);
    setActive(null);
  };

  const clear = () => {
    if (active === null) return;
    const next = [...value];
    next[active - 1] = null;
    onChange(next);
    setActive(null);
  };

  return (
    <>
      <GappedText
        text={text}
        renderGap={(n) => {
          const v = value[n - 1];
          const cls = [styles.slot, active === n && styles.slotActive, v !== null && styles.slotFilled]
            .filter(Boolean)
            .join(" ");
          return (
            <>
              <button
                type="button"
                className={cls}
                aria-pressed={active === n}
                disabled={disabled}
                onClick={() => setActive(active === n ? null : n)}
              >
                Hueco {n}
                {v !== null && v !== undefined && <strong>· {letterOf(v)}</strong>}
              </button>
              {renderAfterGap?.(n)}
            </>
          );
        }}
      />
      {!disabled && (
        <p style={{ fontSize: 13, color: "var(--text-3)", margin: "0 0 var(--space-2)" }}>
          {active === null ? "Toca un hueco y después la opción que va en él." : `Elige la opción para el hueco ${active}.`}
        </p>
      )}
      {active !== null && value[active - 1] !== null && !disabled && (
        <div style={{ marginBottom: "var(--space-3)" }}>
          <Button onClick={clear}>Quitar</Button>
        </div>
      )}
      <div className={styles.choices}>
        {order.map((orig, pos) => {
          const usedBy = value.findIndex((v) => v === orig);
          const blocked = usedBy !== -1 && (active === null || usedBy !== active - 1);
          return (
            <button
              key={orig}
              type="button"
              className={`${styles.choice} ${usedBy !== -1 ? styles.optionUsed : ""}`}
              aria-disabled={blocked}
              disabled={disabled}
              onClick={() => !blocked && assign(orig)}
            >
              <span className={styles.letter} aria-hidden="true">
                {LETTERS[pos]}
              </span>
              <span>{options[orig]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
