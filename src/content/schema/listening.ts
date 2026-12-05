import { z } from "zod";
import { checkMarkers, common, inRange, options, str } from "./reading";

export const LISTENING_TYPES = [
  {
    id: "l-mc-1",
    nombre: "Audio corto, 1 pregunta",
    descripcion: "Una grabación breve (un monólogo o un diálogo) y una pregunta con 3 opciones.",
    consejo: "Lee la situación y la pregunta antes de escuchar. Las tres opciones suelen mencionarse; solo una responde a la pregunta.",
  },
  {
    id: "l-mc-2",
    nombre: "Audio, 2 preguntas",
    descripcion: "Una grabación algo más larga con 2 preguntas de 3 opciones, en el orden del audio.",
    consejo: "La primera respuesta suele estar en la primera mitad. No te quedes atascado: escucharás el audio dos veces.",
  },
  {
    id: "l-mc-5",
    nombre: "Audio largo, 5 preguntas",
    descripcion: "Una entrevista o charla larga con 5 preguntas de 3 opciones que siguen el orden del audio.",
    consejo: "Usa la primera escucha para orientarte y la segunda para confirmar. Atención a opiniones y matices, no solo a datos.",
  },
  {
    id: "l-sentence",
    nombre: "Completar frases",
    descripcion: "Una persona habla y completas 5 frases con lo que dice, con un máximo de 3 palabras por hueco.",
    consejo: "Escribe las palabras exactas que oyes. Antes de escuchar, piensa qué tipo de palabra falta (número, nombre, lugar…).",
  },
  {
    id: "l-match-1",
    nombre: "Emparejar, 5 hablantes",
    descripcion: "Cinco personas hablan sobre un mismo tema. Para cada una eliges la opción correcta entre 8 (sobran 3).",
    consejo: "Cada hablante suele mencionar varias opciones; quédate con la idea principal, no con la palabra que suena igual.",
  },
  {
    id: "l-match-2",
    nombre: "Emparejar, 3 hablantes × 2 tareas",
    descripcion: "Tres personas hablan. Para cada una respondes dos preguntas, cada una con 5 opciones (6 respuestas en total).",
    consejo: "Lee las dos tareas antes de escuchar: en la primera escucha céntrate en una y en la segunda, en la otra.",
  },
] as const;

export type ListeningType = (typeof LISTENING_TYPES)[number]["id"];
const TYPE_IDS = LISTENING_TYPES.map((t) => t.id) as [ListeningType, ...ListeningType[]];
export const listeningTypeSchema = z.enum(TYPE_IDS);

/** Voces de Kokoro usadas en los audios (b = británico, a = americano; f = mujer, m = hombre). */
export const VOICES = [
  "bf_emma",
  "bf_isabella",
  "bm_george",
  "bm_fable",
  "af_heart",
  "af_bella",
  "af_nicole",
  "af_sarah",
  "am_michael",
  "am_fenrir",
  "am_puck",
] as const;
export type Voice = (typeof VOICES)[number];

export function voiceLang(v: Voice): "en-GB" | "en-US" {
  return v.startsWith("b") ? "en-GB" : "en-US";
}
export function voiceGender(v: Voice): "f" | "m" {
  return v[1] === "f" ? "f" : "m";
}

const segment = z.object({ speaker: str, voice: z.enum(VOICES), text: str });
const clip = z.object({ segments: z.array(segment).min(1) });
const clips = (n: number) => z.array(clip).length(n);

const listeningCommon = {
  ...common,
  title: str.optional(),
  /** Situación en inglés, como en el examen: "You hear a woman talking about…". */
  context: str,
  /** Lo añade el cargador: URL del audio de cada grabación, o null si aún no existe. */
  audio: z.array(z.string().nullable()).optional(),
};

const mc3 = z
  .object({ prompt: str, options: options(3, 3), answer: z.number().int(), explanation: str })
  .superRefine((q, ctx) => inRange(q.answer, 3, ctx, ["answer"]));

function distinctInRange(answers: number[], n: number, ctx: z.RefinementCtx, path: (string | number)[]) {
  answers.forEach((a, i) => inRange(a, n, ctx, [...path, i]));
  if (new Set(answers).size !== answers.length) ctx.addIssue({ code: "custom", path, message: "Las respuestas deben ser distintas" });
}

const mc1 = z
  .object({ ...listeningCommon, type: z.literal("l-mc-1"), clips: clips(1), question: str, options: options(3, 3), answer: z.number().int(), explanation: str })
  .superRefine((v, ctx) => inRange(v.answer, 3, ctx, ["answer"]));

const mc2 = z.object({ ...listeningCommon, type: z.literal("l-mc-2"), clips: clips(1), questions: z.array(mc3).length(2) });
const mc5 = z.object({ ...listeningCommon, type: z.literal("l-mc-5"), clips: clips(1), questions: z.array(mc3).length(5) });

const sentence = z
  .object({
    ...listeningCommon,
    type: z.literal("l-sentence"),
    clips: clips(1),
    text: str,
    gaps: z
      .array(
        z.object({
          accepted: z.array(str.refine((s) => s.trim().split(/\s+/).length <= 3, "Máximo 3 palabras")).min(1),
          explanation: str,
        }),
      )
      .length(5),
  })
  .superRefine((v, ctx) => checkMarkers(v.text, 5, ctx, "text"));

const match1 = z
  .object({
    ...listeningCommon,
    type: z.literal("l-match-1"),
    question: str,
    clips: clips(5),
    options: options(8, 8),
    answers: z.array(z.number().int()).length(5),
    explanations: z.array(str).length(5),
  })
  .superRefine((v, ctx) => distinctInRange(v.answers, 8, ctx, ["answers"]));

const match2Task = z
  .object({ question: str, options: options(5, 5), answers: z.array(z.number().int()).length(3) })
  .superRefine((t, ctx) => distinctInRange(t.answers, 5, ctx, ["answers"]));

const match2 = z.object({
  ...listeningCommon,
  type: z.literal("l-match-2"),
  clips: clips(3),
  tasks: z.array(match2Task).length(2),
  explanations: z.array(str).length(6),
});

export const listeningItemSchema = z.discriminatedUnion("type", [mc1, mc2, mc5, sentence, match1, match2]);

export type ListeningItem = z.infer<typeof listeningItemSchema>;
export type ListeningSegment = z.infer<typeof segment>;
export type ListeningClip = z.infer<typeof clip>;
