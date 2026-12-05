import { z } from "zod";

export const LEVELS = ["B1", "B2", "C1", "C2"] as const;
export type Level = (typeof LEVELS)[number];

export const READING_TYPES = [
  {
    id: "r-short-mc",
    nombre: "Textos breves",
    descripcion: "Un aviso, etiqueta, mensaje o email corto. Eliges la frase que mejor resume lo que dice, entre 3 opciones.",
    consejo: "Identifica quién escribe, a quién y para qué. Desconfía de opciones que repiten palabras del texto pero cambian el sentido.",
  },
  {
    id: "r-gap-mc-1",
    nombre: "Frase con un hueco",
    descripcion: "Una sola frase con un hueco. Eliges la palabra o expresión correcta entre 3 o 4 opciones.",
    consejo: "Fíjate en lo que rodea al hueco: preposiciones, colocaciones y la gramática que exige la frase.",
  },
  {
    id: "r-gap-mc-5",
    nombre: "Texto con 5 huecos y opciones",
    descripcion: "Un texto con 5 huecos. Para cada uno eliges entre 3 o 4 opciones.",
    consejo: "Suelen evaluar vocabulario preciso: colocaciones, phrasal verbs y matices entre sinónimos.",
  },
  {
    id: "r-open-gap-5",
    nombre: "Texto con 5 huecos abiertos",
    descripcion: "Un texto corto con 5 huecos. Escribes tú una sola palabra en cada uno.",
    consejo: "Casi siempre falta una palabra gramatical: preposición, artículo, pronombre relativo, auxiliar o conector.",
  },
  {
    id: "r-mc-5",
    nombre: "Texto largo, 5 preguntas",
    descripcion: "Un texto largo con 5 preguntas de opción múltiple que siguen el orden del texto.",
    consejo: "Lee primero la pregunta, localiza el párrafo y busca la idea, no la palabra exacta.",
  },
  {
    id: "r-mc-2",
    nombre: "Texto, 2 preguntas",
    descripcion: "Un texto con 2 preguntas de opción múltiple, en el orden del texto.",
    consejo: "La segunda pregunta suele referirse a la opinión o intención del autor.",
  },
  {
    id: "r-missing-para",
    nombre: "Párrafos que faltan",
    descripcion: "Se han quitado 5 párrafos de un texto. Colocas cada uno en su sitio eligiendo entre 6.",
    consejo: "Busca referencias: pronombres, fechas, nombres y conectores que enlazan con el párrafo anterior y el siguiente.",
  },
  {
    id: "r-missing-sentence",
    nombre: "Frases que faltan",
    descripcion: "Se han quitado 5 frases de un texto. Colocas cada una en su hueco eligiendo entre 8.",
    consejo: "Mira la frase de antes y la de después del hueco: la correcta encaja con ambas.",
  },
  {
    id: "r-multi-match",
    nombre: "Emparejar entre textos",
    descripcion: "Cuatro textos breves (A-D). Para cada enunciado decides en qué texto aparece esa información.",
    consejo: "Lee los enunciados primero y subraya la idea clave; los textos suelen decirla con otras palabras.",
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
