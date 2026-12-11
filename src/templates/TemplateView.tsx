import { splitSlots, type Template } from "@/content/schema/templates";
import styles from "./templates.module.css";

export function Slotted({ text }: { text: string }) {
  return (
    <>
      {splitSlots(text).map((p, i) =>
        p.slot ? (
          <mark key={i} className={styles.slot}>
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/** One line with its [slots] highlighted. */
export function TemplateLine({ text }: { text: string }) {
  return (
    <p className={styles.line}>
      <Slotted text={text} />
    </p>
  );
}

/** The template as one continuous text, a paragraph per block (a line ending in a comma, like a greeting or sign-off, starts a new line). */
export function TemplateText({ template }: { template: Template }) {
  return (
    <section className={styles.text} aria-label="Whole text">
      {template.blocks.map((b) => (
        <p key={b.label}>
          {b.lines.map((l, i) => (
            <span key={l}>
              {i > 0 && (b.lines[i - 1].endsWith(",") ? <br /> : " ")}
              <Slotted text={l} />
            </span>
          ))}
        </p>
      ))}
    </section>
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
          {b.fills && (
            <details className={styles.fills}>
              <summary>C2 fillers</summary>
              <dl>
                {Object.entries(b.fills).map(([slot, options]) => (
                  <div key={slot}>
                    <dt>
                      <mark className={styles.slot}>{slot}</mark>
                    </dt>
                    {options.map((o) => (
                      <dd key={o}>{o}</dd>
                    ))}
                  </div>
                ))}
              </dl>
            </details>
          )}
        </section>
      ))}
    </div>
  );
}

/** A master template filled in for a real task, at C2. */
export function FilledExample({ template }: { template: Template }) {
  if (!template.example) return null;
  return (
    <section className={styles.text} aria-label="Filled-in example">
      {template.example.split(/\n\n/).map((para, i) => (
        <p key={i} style={{ whiteSpace: "pre-line" }}>
          {para}
        </p>
      ))}
    </section>
  );
}
