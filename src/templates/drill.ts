import { splitSlots, type Template, type TemplateSection } from "@/content/schema/templates";

/** A gap to fill when practising a template; `key` is unique within the template ("2:[reason]"). */
export type DrillGap = { key: string; block: string; slot: string; hint: string };

/** The exam's word minimum for the Writing templates (none for Speaking). */
export const DRILL_MIN_WORDS: Partial<Record<TemplateSection, number>> = { email: 50, essay: 250 };

/** Rough time to aim for, in minutes, as in the exam. */
export const DRILL_MINUTES: Record<TemplateSection, number> = {
  email: 15,
  essay: 40,
  speaking: 2,
  warmup: 1,
  presentation: 1,
  summary: 2,
  recommendation: 1,
  argument: 1,
};

/** Every gap of the template, once per block, in order. */
export function drillGaps(t: Template): DrillGap[] {
  return t.blocks.flatMap((b, i) => {
    const seen = new Set<string>();
    return b.lines.flatMap((line) =>
      splitSlots(line)
        .filter((p) => p.slot && !seen.has(p.text) && seen.add(p.text))
        .map((p) => ({ key: `${i}:${p.text}`, block: b.label, slot: p.text, hint: line })),
    );
  });
}

/** The template with what was written in its gaps: a paragraph per block; an empty gap stays as [slot]. */
export function assembleDrill(t: Template, values: Record<string, string>): string {
  return t.blocks
    .map((b, i) => {
      const lines = b.lines.map((line) => splitSlots(line).map((p) => (p.slot ? values[`${i}:${p.text}`]?.trim() || p.text : p.text)).join(""));
      return lines.reduce((acc, line, j) => (j === 0 ? line : acc + (lines[j - 1].endsWith(",") ? "\n" : " ") + line), "");
    })
    .join("\n\n");
}
