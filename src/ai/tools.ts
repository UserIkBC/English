import { tool } from "ai";
import { z } from "zod";
import { LEGAL_AREAS, TOPICS, VOCAB_CATEGORIES, VOCAB_LEVELS } from "@/content/schema/vocab";

/** At most this many words per deck action. */
export const MAX_DECK_TERMS = 20;

/**
 * The assistant's tools. None has `execute`: the app runs them in the browser
 * (and asks the user to confirm the ones that change the deck).
 */
export const AI_TOOLS = {
  addToDeck: tool({
    description:
      "Propose adding words or expressions to the user's review deck. The app asks the user to confirm. Give the Spanish translation and a short example for each, in case the word is not in the app's bank.",
    inputSchema: z.object({
      terms: z
        .array(z.object({ term: z.string().min(1).max(80), translation: z.string().min(1).max(120), example: z.string().max(300).optional() }))
        .min(1)
        .max(MAX_DECK_TERMS),
    }),
  }),
  removeFromDeck: tool({
    description: "Propose removing words from the user's review deck. The app asks the user to confirm.",
    inputSchema: z.object({ terms: z.array(z.string().min(1).max(80)).min(1).max(MAX_DECK_TERMS) }),
  }),
  startPractice: tool({
    description: "Open a vocabulary practice session with these filters. All filters are optional.",
    inputSchema: z.object({
      filters: z.object({
        categories: z.array(z.enum(VOCAB_CATEGORIES)).optional(),
        topics: z.array(z.enum(TOPICS)).optional(),
        levels: z.array(z.enum(VOCAB_LEVELS)).optional(),
        verb: z.string().max(30).optional().describe("Base verb of phrasal verbs, e.g. 'put'"),
        particle: z.string().max(20).optional().describe("Particle of phrasal verbs, e.g. 'off'"),
        area: z.enum(LEGAL_AREAS).optional().describe("Only for legal English"),
        count: z.number().int().min(5).max(50).optional(),
      }),
    }),
  }),
  openExamTask: tool({
    description:
      "Open an exam practice task. Reading and listening: type is a task type id (e.g. 'r-gap-mc-1', 'l-mc-1'). Writing: type is '1' (email) or '2' (essay). Speaking: type is a part id ('warmup', 'presentation', 'summary', 'recommendation', 'argument'). Without type, the skill's menu opens.",
    inputSchema: z.object({ skill: z.enum(["reading", "listening", "writing", "speaking"]), type: z.string().max(40).optional() }),
  }),
  getMyProgress: tool({
    description: "Get a summary of the user's progress (deck, reviews due, recent exam and writing scores) to give advice.",
    inputSchema: z.object({}),
  }),
  showQuiz: tool({
    description: "Show the user a short interactive quiz. Use options for multiple choice; leave them out for a typed answer.",
    inputSchema: z.object({
      title: z.string().min(1).max(120),
      questions: z
        .array(
          z.object({
            prompt: z.string().min(1).max(500),
            options: z.array(z.string().min(1).max(200)).min(2).max(4).optional(),
            answer: z.string().min(1).max(200),
            explanation: z.string().min(1).max(500),
          }),
        )
        .min(1)
        .max(10),
    }),
  }),
};

export type AiToolName = keyof typeof AI_TOOLS;

/** After these the conversation waits for the user: the client does not call the model again. */
export const CLIENT_FINISHING_TOOLS: AiToolName[] = ["startPractice", "openExamTask", "addToDeck", "removeFromDeck", "showQuiz"];
