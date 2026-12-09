import { z } from "zod";

/**
 * Linguaskill General Speaking (format from October 2025): an unmarked warm-up and four marked parts,
 * about 16 minutes on a computer with headphones and a microphone. Cambridge publishes only some timings;
 * the others are left out rather than guessed.
 */
export const SPEAKING_PARTS = [
  {
    id: "warmup",
    label: "Warm-up",
    what: "Three simple questions about you. They are not marked, but they set your rhythm for the rest of the test.",
    timing: "Short answers",
    tips: [
      "Answer in two or three sentences: a direct answer, then a reason or an example.",
      "Use it to get your voice and your confidence going. Don't memorise answers word for word: it sounds unnatural.",
      "Prepare a few flexible facts about yourself (studies, work, city, free time, plans) that fit many questions.",
    ],
    phrases: [
      "Well, at the moment I'm…",
      "I'd say that…",
      "To be honest, I'm not really into…, but…",
      "What I enjoy most about it is…",
      "Ever since I was a child, I've…",
      "I'm hoping to… in the near future.",
      "It depends, really. On weekdays…, whereas at weekends…",
    ],
  },
  {
    id: "presentation",
    label: "Part 1 · Presentation",
    what: "You get a topic with three bullet points and talk about it on your own.",
    timing: "1 minute",
    tips: [
      "Cover the three bullet points, in order: they are your structure. Spend about 15–20 seconds on each.",
      "Start with one sentence that introduces the topic and finish with a short conclusion if you have time.",
      "Give a concrete example or a personal experience for at least one point: it adds range and sounds natural.",
      "If you finish early, add a reason or an example; if the time runs out mid-sentence, that's fine.",
    ],
    phrases: [
      "I'm going to talk about…",
      "First of all, …",
      "Moving on to the second point, …",
      "A good example of this is…",
      "As for…, I think…",
      "Finally, …",
      "All in all, I'd say that…",
    ],
  },
  {
    id: "summary",
    label: "Part 2 · Summary and discussion",
    what: "You hear part of a meeting or tutorial with four key points and summarise them for a colleague or classmate who missed it. Then they ask you three follow-up questions on the same topic and you give your opinion.",
    timing: "40 seconds to summarise",
    tips: [
      "In the exam you hear the key points. Here you read them: practise saying them in your own words, not repeating them.",
      "Mention all four points, briefly. Forty seconds is about 10 seconds per point.",
      "Use reporting language (they said, it was agreed, the main concern was…) and link the points.",
      "In the follow-up questions, give a clear opinion, a reason and an example. Don't just say yes or no.",
    ],
    phrases: [
      "You missed the meeting, so here's a quick summary.",
      "The main point was that…",
      "They also mentioned that…",
      "Another thing that came up was…",
      "It was agreed that…",
      "Finally, they pointed out that…",
      "Personally, I think… because…",
      "That's a tricky one, but on balance I'd say…",
    ],
  },
  {
    id: "recommendation",
    label: "Part 3 · Recommendation",
    what: "You read a message from a friend or colleague explaining what they need, plus some information about the options. You recommend one and explain why it suits them.",
    timing: "Not published",
    tips: [
      "Read their needs first and underline them mentally: your recommendation must answer every one.",
      "Choose one option clearly. Then justify it point by point using their needs.",
      "Say briefly why the other options are less suitable: it shows you compared them.",
      "Speak to them as a friend or colleague (natural, friendly register), not as a report.",
    ],
    phrases: [
      "I've had a look at the options and I'd definitely go for…",
      "The main reason is that you said you need…",
      "It's also ideal because…",
      "On top of that, …",
      "I wouldn't choose… because…",
      "The only downside is…, but…",
      "So, all things considered, … is your best bet.",
    ],
  },
  {
    id: "argument",
    label: "Part 4 · Argument",
    what: "You get a statement. You present arguments for and against it, reach a conclusion and explain the reasons for your final view.",
    timing: "Not published",
    tips: [
      "Structure: one or two arguments for, one or two against, then your conclusion with the decisive reason.",
      "Make each argument specific: a consequence, an example, who it affects.",
      "Your conclusion must be clear. It's fine to agree partly, but say which side weighs more and why.",
      "Use a range of linkers (on the one hand, however, what's more, that said) — it is part of the mark.",
    ],
    phrases: [
      "There are strong arguments on both sides.",
      "On the one hand, supporters would argue that…",
      "What's more, …",
      "On the other hand, critics point out that…",
      "That said, …",
      "Weighing it all up, I've come to the conclusion that…",
      "The decisive factor for me is…",
      "So, to a large extent, I agree / disagree with the statement.",
    ],
  },
] as const;

export type SpeakingPartId = (typeof SPEAKING_PARTS)[number]["id"];
export type SpeakingPartInfo = (typeof SPEAKING_PARTS)[number];

const str = z.string().trim().min(1);

const warmup = z.object({ id: z.string().regex(/^s0-[a-z0-9-]+$/), part: z.literal("warmup"), topic: str, question: str });
const presentation = z.object({
  id: z.string().regex(/^s1-[a-z0-9-]+$/),
  part: z.literal("presentation"),
  topic: str,
  title: str,
  points: z.tuple([str, str, str]),
});
const summary = z.object({
  id: z.string().regex(/^s2-[a-z0-9-]+$/),
  part: z.literal("summary"),
  topic: str,
  setting: str,
  keyPoints: z.tuple([str, str, str, str]),
  questions: z.tuple([str, str, str]),
});
const recommendation = z.object({
  id: z.string().regex(/^s3-[a-z0-9-]+$/),
  part: z.literal("recommendation"),
  topic: str,
  from: str,
  message: str,
  options: z.array(z.object({ name: str, details: str })).min(2).max(4),
});
const argument = z.object({ id: z.string().regex(/^s4-[a-z0-9-]+$/), part: z.literal("argument"), topic: str, statement: str });

export const speakingItemSchema = z.discriminatedUnion("part", [warmup, presentation, summary, recommendation, argument]);
export type SpeakingItem = z.infer<typeof speakingItemSchema>;
