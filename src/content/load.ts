import "server-only";
import { z } from "zod";
import { readingItemSchema, type ReadingItem, type ReadingType } from "./schema/reading";
import shortMc from "../../content/reading/r-short-mc.json";
import gapMc1 from "../../content/reading/r-gap-mc-1.json";
import gapMc5 from "../../content/reading/r-gap-mc-5.json";
import openGap5 from "../../content/reading/r-open-gap-5.json";
import mc5 from "../../content/reading/r-mc-5.json";
import mc2 from "../../content/reading/r-mc-2.json";
import missingPara from "../../content/reading/r-missing-para.json";
import missingSentence from "../../content/reading/r-missing-sentence.json";
import multiMatch from "../../content/reading/r-multi-match.json";

const ALL: ReadingItem[] = z
  .array(readingItemSchema)
  .parse([...shortMc, ...gapMc1, ...gapMc5, ...openGap5, ...mc5, ...mc2, ...missingPara, ...missingSentence, ...multiMatch]);

/** Exam Reading items (legal-themed texts are left out: they belong to Legal English). */
export function getReadingItems(type?: ReadingType): ReadingItem[] {
  return ALL.filter((i) => i.theme !== "legal" && (!type || i.type === type));
}

import { listeningItemSchema, type ListeningItem, type ListeningType } from "./schema/listening";
import { audioUrls, type AudioManifest } from "./audio";
import lMc1 from "../../content/listening/l-mc-1.json";
import lMc2 from "../../content/listening/l-mc-2.json";
import lMc5 from "../../content/listening/l-mc-5.json";
import lSentence from "../../content/listening/l-sentence.json";
import lMatch1 from "../../content/listening/l-match-1.json";
import lMatch2 from "../../content/listening/l-match-2.json";
import manifest from "../../content/listening/audio-manifest.json";

const LISTENING: ListeningItem[] = z
  .array(listeningItemSchema)
  .parse([...lMc1, ...lMc2, ...lMc5, ...lSentence, ...lMatch1, ...lMatch2])
  .map((it) => ({ ...it, audio: audioUrls(it, manifest as AudioManifest) }));

/** Ejercicios de Listening con la URL de su audio (o null si aún no se ha generado). */
export function getListeningItems(type?: ListeningType): ListeningItem[] {
  return LISTENING.filter((i) => i.theme !== "legal" && (!type || i.type === type));
}

/** Legal-themed Reading and Listening items, in exam format, for the Legal English section. */
export function getLegalPractice(type?: ReadingType | ListeningType): (ReadingItem | ListeningItem)[] {
  return [...ALL, ...LISTENING].filter((i) => i.theme === "legal" && (!type || i.type === type));
}

import { readingMinutes, storySchema, type Story } from "./schema/story";
import stories01 from "../../content/stories/stories-01.json";
import stories02 from "../../content/stories/stories-02.json";
import stories03 from "../../content/stories/stories-03.json";
import stories04 from "../../content/stories/stories-04.json";
import stories05 from "../../content/stories/stories-05.json";
import stories06 from "../../content/stories/stories-06.json";
import stories07 from "../../content/stories/stories-07.json";
import stories08 from "../../content/stories/stories-08.json";
import stories09 from "../../content/stories/stories-09.json";
import stories10 from "../../content/stories/stories-10.json";
import stories11 from "../../content/stories/stories-11.json";
import stories12 from "../../content/stories/stories-12.json";

export type StoryWithMinutes = Story & { minutes: number };

const STORIES: StoryWithMinutes[] = z
  .array(storySchema)
  .parse([...stories01, ...stories02, ...stories03, ...stories04, ...stories05, ...stories06, ...stories07, ...stories08, ...stories09, ...stories10, ...stories11, ...stories12])
  .map((s) => ({ ...s, minutes: readingMinutes(s.paragraphs) }));

export function getStories(): StoryWithMinutes[] {
  return STORIES;
}

export function getStory(id: string): StoryWithMinutes | undefined {
  return STORIES.find((s) => s.id === id);
}

export { getVocab, getVocabEntry } from "./vocabData";

import { writingPromptSchema, type WritingPart, type WritingPrompt } from "./schema/writing";
import writing1 from "../../content/writing/part1.json";
import writing2 from "../../content/writing/part2.json";

const WRITING: WritingPrompt[] = z.array(writingPromptSchema).parse([...writing1, ...writing2]);

/** Writing prompts, optionally of one part. */
export function getWritingPrompts(part?: WritingPart): WritingPrompt[] {
  return part ? WRITING.filter((p) => p.part === part) : WRITING;
}

export function getWritingPrompt(id: string): WritingPrompt | undefined {
  return WRITING.find((p) => p.id === id);
}

import { speakingItemSchema, type SpeakingItem, type SpeakingPartId } from "./schema/speaking";
import speakingWarmup from "../../content/speaking/warmup.json";
import speakingPresentation from "../../content/speaking/presentation.json";
import speakingSummary from "../../content/speaking/summary.json";
import speakingRecommendation from "../../content/speaking/recommendation.json";
import speakingArgument from "../../content/speaking/argument.json";

const SPEAKING: SpeakingItem[] = z
  .array(speakingItemSchema)
  .parse([...speakingWarmup, ...speakingPresentation, ...speakingSummary, ...speakingRecommendation, ...speakingArgument]);

/** Speaking tasks of one part, in bank order. */
export function getSpeakingItems(part: SpeakingPartId): SpeakingItem[] {
  return SPEAKING.filter((i) => i.part === part);
}

export function getSpeakingItem(id: string): SpeakingItem | undefined {
  return SPEAKING.find((i) => i.id === id);
}

import speakingVocab from "../../content/speaking/vocabulary.json";

const SPEAKING_VOCAB = z.record(z.string(), z.array(z.object({ term: z.string().min(1), meaning: z.string().min(1) }))).parse(speakingVocab);

/** Useful C1/C2 expressions for a Speaking topic (empty if the topic has none). */
export function getSpeakingVocab(topic: string): { term: string; meaning: string }[] {
  return SPEAKING_VOCAB[topic] ?? [];
}
