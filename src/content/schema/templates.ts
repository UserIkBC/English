import { z } from "zod";

/** Where a template is used: the two Writing tasks, Speaking in general, and each Speaking part. */
export const TEMPLATE_SECTIONS = ["email", "essay", "speaking", "warmup", "presentation", "summary", "recommendation", "argument"] as const;
export type TemplateSection = (typeof TEMPLATE_SECTIONS)[number];

export const TEMPLATE_SECTION_LABEL: Record<TemplateSection, string> = {
  email: "Writing Part 1 · Email",
  essay: "Writing Part 2 · Essay",
  speaking: "Speaking · Any part",
  warmup: "Speaking · Warm-up",
  presentation: "Speaking Part 1 · Presentation",
  summary: "Speaking Part 2 · Summary",
  recommendation: "Speaking Part 3 · Recommendation",
  argument: "Speaking Part 4 · Argument",
};

/**
 * "master": one per exam task, a complete text where you only fill the gaps. "variant": versions for particular
 * types of task, to mix with the master. "phrases": a bank of phrases for openings, links and closings.
 */
export const TEMPLATE_SETS = ["master", "variant", "phrases"] as const;

export const TEMPLATE_SET_LABEL: Record<(typeof TEMPLATE_SETS)[number], string> = { master: "Master template", variant: "Variant", phrases: "Phrase bank" };
export type TemplateSet = (typeof TEMPLATE_SETS)[number];

const str = z.string().trim().min(1);

/** A line is a sentence to learn; the parts to change are in [square brackets]. */
const block = z.object({
  label: str,
  lines: z.array(str).min(1),
  note: str.optional(),
  /** C2 examples of what to put in each gap of this block, keyed by the gap as written: "[reason]". */
  fills: z.record(z.string(), z.array(str).min(2).max(3)).optional(),
});

export const templateSchema = z
  .object({
    id: z.string().regex(/^t-[a-z0-9-]+$/),
    section: z.enum(TEMPLATE_SECTIONS),
    set: z.enum(TEMPLATE_SETS),
    title: str,
    /** In Spanish: when to use it. */
    when: str,
    blocks: z.array(block).min(2),
    /** The template filled in for a real task, at C2 (paragraphs separated by a blank line). Required for masters. */
    example: str.optional(),
  })
  .superRefine((t, ctx) => {
    if (t.set === "master" && !t.example) ctx.addIssue({ code: "custom", path: ["example"], message: "Una plantilla maestra necesita un ejemplo completo" });
    for (const [i, b] of t.blocks.entries()) {
      for (const [j, line] of b.lines.entries()) {
        const open = (line.match(/\[/g) ?? []).length;
        const close = (line.match(/\]/g) ?? []).length;
        if (open !== close || /\[[^\]]*\[/.test(line)) ctx.addIssue({ code: "custom", path: ["blocks", i, "lines", j], message: "Corchetes sin cerrar" });
      }
      for (const key of Object.keys(b.fills ?? {}))
        if (!b.lines.some((l) => l.includes(key))) ctx.addIssue({ code: "custom", path: ["blocks", i, "fills", key], message: "Ese hueco no está en el bloque" });
    }
  });

export type Template = z.infer<typeof templateSchema>;
export type TemplateBlock = Template["blocks"][number];

/** Splits a line into fixed text and [slots]. */
export function splitSlots(line: string): { text: string; slot: boolean }[] {
  return line
    .split(/(\[[^\]]+\])/)
    .filter(Boolean)
    .map((text) => ({ text, slot: /^\[[^\]]+\]$/.test(text) }));
}
