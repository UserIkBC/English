import { z } from "zod";
import { LEVELS, str } from "./reading";

/** Escenas de portada: ilustraciones planas en el estilo de la maqueta aprobada. */
export const SCENES = [
  "lighthouse",
  "city",
  "forest",
  "desk",
  "train",
  "mountain",
  "window",
  "boat",
  "bridge",
  "garden",
  "scales",
  "road",
] as const;
export type Scene = (typeof SCENES)[number];

export const EXPRESSION_TYPES = ["phrasal verb", "idiom", "collocation", "false friend", "word", "legal"] as const;
export type ExpressionType = (typeof EXPRESSION_TYPES)[number];

export const EXPRESSION_TYPE_ES: Record<ExpressionType, string> = {
  "phrasal verb": "Phrasal verb",
  idiom: "Expresión idiomática",
  collocation: "Colocación",
  "false friend": "Falso amigo",
  word: "Palabra",
  legal: "Legal English",
};

const expression = z.object({
  /** Tal como aparece en el texto (se busca sin distinguir mayúsculas, como palabra completa). */
  text: str,
  type: z.enum(EXPRESSION_TYPES),
  /** Definición en inglés. */
  definition: str,
  /** Traducción al español. */
  translation: str,
  /** Otro ejemplo de uso, distinto del texto. */
  example: str,
});
export type StoryExpression = z.infer<typeof expression>;

const question = z
  .object({ prompt: str, options: z.array(str).length(3), answer: z.number().int().min(0).max(2), explanation: str })
  .strict();

const MIN_WORDS = 1500;

export const storySchema = z
  .object({
    id: str,
    title: str,
    level: z.enum(LEVELS),
    /** Tema en español, p. ej. "Trabajo y ambición". */
    theme: str,
    /** Resumen de una línea, en español. */
    summary: str,
    cover: z.object({ scene: z.enum(SCENES) }),
    paragraphs: z.array(str).min(1),
    expressions: z.array(expression).min(10).max(20),
    questions: z.array(question).length(3),
    /** Pregunta de reflexión sobre el mensaje de fondo, en español. */
    reflection: str,
  })
  .superRefine((s, ctx) => {
    const words = wordCount(s.paragraphs);
    if (words < MIN_WORDS) ctx.addIssue({ code: "custom", path: ["paragraphs"], message: `Solo ${words} palabras (mínimo ${MIN_WORDS})` });
    s.expressions.forEach((e, i) => {
      if (!s.paragraphs.some((p) => exprRegex(e.text).test(p)))
        ctx.addIssue({ code: "custom", path: ["expressions", i, "text"], message: `"${e.text}" no aparece en el texto` });
    });
  });

export type Story = z.infer<typeof storySchema>;

export function wordCount(paragraphs: string[]): number {
  return paragraphs.reduce((n, p) => n + p.split(/\s+/).filter(Boolean).length, 0);
}

/** Minutos de lectura a 200 palabras por minuto, redondeados (mínimo 1). */
export function readingMinutes(paragraphs: string[]): number {
  return Math.max(1, Math.round(wordCount(paragraphs) / 200));
}

function exprRegex(text: string, flags = "i"): RegExp {
  const escaped = text.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z])`, flags);
}

export type Segment = { text: string; expr?: number };

/**
 * Parte cada párrafo en trozos y marca la primera aparición de cada expresión clave en la historia.
 * Si esa aparición se solapa con otra ya marcada, usa la siguiente.
 */
export function segmentStory(paragraphs: string[], expressions: Pick<StoryExpression, "text">[]): Segment[][] {
  const marks: { start: number; end: number; expr: number }[][] = paragraphs.map(() => []);
  expressions.forEach((e, ei) => {
    for (let pi = 0; pi < paragraphs.length; pi++) {
      const re = exprRegex(e.text, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(paragraphs[pi]))) {
        const start = m.index;
        const end = start + m[0].length;
        if (!marks[pi].some((k) => start < k.end && end > k.start)) {
          marks[pi].push({ start, end, expr: ei });
          return;
        }
      }
    }
  });
  return paragraphs.map((p, pi) => {
    const out: Segment[] = [];
    let pos = 0;
    for (const k of marks[pi].sort((a, b) => a.start - b.start)) {
      if (k.start > pos) out.push({ text: p.slice(pos, k.start) });
      out.push({ text: p.slice(k.start, k.end), expr: k.expr });
      pos = k.end;
    }
    if (pos < p.length) out.push({ text: p.slice(pos) });
    return out;
  });
}
