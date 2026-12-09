import { z } from "zod";

export const LEVELS = ["B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

export const READING_TYPES = [
  {
    id: "r-short-mc",
    name: "Short texts",
    description: "A notice, label, message or short email. Choose the sentence that best sums up what it says, from 3 options.",
    tip: "Work out who is writing, to whom and why. Be wary of options that repeat words from the text but change the meaning.",
  },
  {
    id: "r-gap-mc-1",
    name: "Sentence with one gap",
    description: "A single sentence with one gap. Choose the right word or phrase from 3 or 4 options.",
    tip: "Look at what surrounds the gap: prepositions, collocations and the grammar the sentence needs.",
  },
  {
    id: "r-gap-mc-5",
    name: "Text with 5 gaps and options",
    description: "A text with 5 gaps. For each gap, choose from 3 or 4 options.",
    tip: "These usually test precise vocabulary: collocations, phrasal verbs and shades of meaning between synonyms.",
  },
  {
    id: "r-open-gap-5",
    name: "Text with 5 open gaps",
    description: "A short text with 5 gaps. You write one word in each.",
    tip: "The missing word is almost always a grammar word: a preposition, article, relative pronoun, auxiliary or linker.",
  },
  {
    id: "r-mc-5",
    name: "Long text, 5 questions",
    description: "A long text with 5 multiple-choice questions that follow the order of the text.",
    tip: "Read the question first, find the paragraph and look for the idea, not the exact words.",
  },
  {
    id: "r-mc-2",
    name: "Text, 2 questions",
    description: "A text with 2 multiple-choice questions, in the order of the text.",
    tip: "The second question is often about the writer's opinion or purpose.",
  },
  {
    id: "r-missing-para",
    name: "Missing paragraphs",
    description: "Five paragraphs have been removed from a text. Put each one back in place, choosing from 6.",
    tip: "Look for links: pronouns, dates, names and linkers that connect with the paragraph before and the one after.",
  },
  {
    id: "r-missing-sentence",
    name: "Missing sentences",
    description: "Five sentences have been removed from a text. Put each one in its gap, choosing from 8.",
    tip: "Look at the sentence before and the sentence after the gap: the right one fits both.",
  },
  {
    id: "r-multi-match",
    name: "Matching across texts",
    description: "Four short texts (A-D). For each statement, decide which text contains that information.",
    tip: "Read the statements first and underline the key idea; the texts usually express it in other words.",
  },
] as const;

export type ReadingType = (typeof READING_TYPES)[number]["id"];
const TYPE_IDS = READING_TYPES.map((t) => t.id) as [ReadingType, ...ReadingType[]];
export const readingTypeSchema = z.enum(TYPE_IDS);

export const common = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  level: z.enum(LEVELS),
  reserved: z.boolean().optional(),
  source: z.literal("bank"),
  /** Legal-themed texts are kept out of exam practice and shown in Legal English instead. */
  theme: z.literal("legal").optional(),
};

export const str = z.string().min(1);
export const options = (min: number, max: number) => z.array(str).min(min).max(max);

/** Comprueba que el texto contiene exactamente {{1}}..{{n}}, cada uno una vez. */
export function checkMarkers(text: string, n: number, ctx: z.RefinementCtx, path: string) {
  const found = [...text.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
  const expected = Array.from({ length: n }, (_, i) => i + 1);
  const sorted = [...found].sort((a, b) => a - b);
  if (sorted.length !== n || sorted.some((v, i) => v !== expected[i])) {
    ctx.addIssue({ code: "custom", path: [path], message: `Debe contener {{1}}..{{${n}}} una vez cada uno` });
  }
}

export function inRange(value: number, len: number, ctx: z.RefinementCtx, path: (string | number)[]) {
  if (!Number.isInteger(value) || value < 0 || value >= len) {
    ctx.addIssue({ code: "custom", path, message: "Respuesta fuera de rango" });
  }
}

const mcQuestion = z
  .object({ prompt: str, options: options(3, 4), answer: z.number().int(), explanation: str })
  .superRefine((q, ctx) => inRange(q.answer, q.options.length, ctx, ["answer"]));

const shortMc = z
  .object({ ...common, type: z.literal("r-short-mc"), text: str, options: options(3, 3), answer: z.number().int(), explanation: str })
  .superRefine((v, ctx) => inRange(v.answer, 3, ctx, ["answer"]));

const gapMc1 = z
  .object({ ...common, type: z.literal("r-gap-mc-1"), sentence: str, options: options(3, 4), answer: z.number().int(), explanation: str })
  .superRefine((v, ctx) => {
    checkMarkers(v.sentence, 1, ctx, "sentence");
    inRange(v.answer, v.options.length, ctx, ["answer"]);
  });

const gapMc5 = z
  .object({
    ...common,
    type: z.literal("r-gap-mc-5"),
    title: str.optional(),
    text: str,
    gaps: z
      .array(
        z
          .object({ options: options(3, 4), answer: z.number().int(), explanation: str })
          .superRefine((g, ctx) => inRange(g.answer, g.options.length, ctx, ["answer"])),
      )
      .length(5),
  })
  .superRefine((v, ctx) => checkMarkers(v.text, 5, ctx, "text"));

const openGap5 = z
  .object({
    ...common,
    type: z.literal("r-open-gap-5"),
    title: str.optional(),
    text: str,
    gaps: z.array(z.object({ accepted: z.array(str).min(1), explanation: str })).length(5),
  })
  .superRefine((v, ctx) => checkMarkers(v.text, 5, ctx, "text"));

const mc5 = z.object({ ...common, type: z.literal("r-mc-5"), title: str.optional(), text: str, questions: z.array(mcQuestion).length(5) });
const mc2 = z.object({ ...common, type: z.literal("r-mc-2"), title: str.optional(), text: str, questions: z.array(mcQuestion).length(2) });

function missing<T extends "r-missing-para" | "r-missing-sentence">(type: T, nOptions: number) {
  return z
    .object({
      ...common,
      type: z.literal(type),
      title: str.optional(),
      text: str,
      options: options(nOptions, nOptions),
      answers: z.array(z.number().int()).length(5),
      explanations: z.array(str).length(5),
    })
    .superRefine((v, ctx) => {
      checkMarkers(v.text, 5, ctx, "text");
      v.answers.forEach((a, i) => inRange(a, nOptions, ctx, ["answers", i]));
      if (new Set(v.answers).size !== v.answers.length) {
        ctx.addIssue({ code: "custom", path: ["answers"], message: "Las respuestas deben ser distintas" });
      }
    });
}

const multiMatch = z.object({
  ...common,
  type: z.literal("r-multi-match"),
  texts: z
    .array(z.object({ label: z.enum(["A", "B", "C", "D"]), title: str.optional(), body: str }))
    .length(4),
  prompts: z
    .array(
      z
        .object({ text: str, answer: z.number().int(), explanation: str })
        .superRefine((p, ctx) => inRange(p.answer, 4, ctx, ["answer"])),
    )
    .min(5)
    .max(10),
});

export const readingItemSchema = z.discriminatedUnion("type", [
  shortMc,
  gapMc1,
  gapMc5,
  openGap5,
  mc5,
  mc2,
  missing("r-missing-para", 6),
  missing("r-missing-sentence", 8),
  multiMatch,
]);

export type ReadingItem = z.infer<typeof readingItemSchema>;
export type ReadingItemOf<T extends ReadingType> = Extract<ReadingItem, { type: T }>;
