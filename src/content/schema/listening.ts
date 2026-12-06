import { z } from "zod";
import { checkMarkers, common, inRange, options, str } from "./reading";

export const LISTENING_TYPES = [
  {
    id: "l-mc-1",
    name: "Short recording, 1 question",
    description: "A short recording (a monologue or a dialogue) and one question with 3 options.",
    tip: "Read the situation and the question before you listen. All three options are often mentioned; only one answers the question.",
  },
  {
    id: "l-mc-2",
    name: "Recording, 2 questions",
    description: "A slightly longer recording with 2 three-option questions, in the order of the recording.",
    tip: "The first answer is usually in the first half. Don't get stuck: you will hear the recording twice.",
  },
  {
    id: "l-mc-5",
    name: "Long recording, 5 questions",
    description: "A long interview or talk with 5 three-option questions that follow the order of the recording.",
    tip: "Use the first listening to find your way and the second to confirm. Listen for opinions and nuance, not just facts.",
  },
  {
    id: "l-sentence",
    name: "Sentence completion",
    description: "One person speaks and you complete 5 sentences with what they say, using no more than 3 words per gap.",
    tip: "Write the exact words you hear. Before listening, think about what kind of word is missing (a number, a name, a place…).",
  },
  {
    id: "l-match-1",
    name: "Matching, 5 speakers",
    description: "Five people talk about the same topic. For each one, choose the right option from 8 (3 are not needed).",
    tip: "Each speaker often mentions several options; go for the main idea, not the word that sounds the same.",
  },
  {
    id: "l-match-2",
    name: "Matching, 3 speakers × 2 tasks",
    description: "Three people speak. For each one you answer two questions, each with 5 options (6 answers in all).",
    tip: "Read both tasks before you listen: focus on one during the first listening and on the other during the second.",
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
