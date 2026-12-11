import { splitSlots, type Template } from "@/content/schema/templates";
import styles from "./templates.module.css";

/** One line with its [slots] highlighted. */
export function TemplateLine({ text }: { text: string }) {
  return (
    <p className={styles.line}>
      {splitSlots(text).map((p, i) =>
        p.slot ? (
          <mark key={i} className={styles.slot}>
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </p>
  );
}

/** A whole template, block by block, with the Spanish notes. */
export function TemplateView({ template, notes = true }: { template: Template; notes?: boolean }) {
  return (
    <div>
      {template.blocks.map((b) => (
        <section key={b.label} className={styles.block} aria-label={b.label}>
          <h3>{b.label}</h3>
          {b.lines.map((l) => (
            <TemplateLine key={l} text={l} />
          ))}
          {notes && b.note && <p className={styles.note}>{b.note}</p>}
        </section>
      ))}
    </div>
  );
}
