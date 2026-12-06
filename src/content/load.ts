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

export function getReadingItems(type?: ReadingType): ReadingItem[] {
  return type ? ALL.filter((i) => i.type === type) : ALL;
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
  return type ? LISTENING.filter((i) => i.type === type) : LISTENING;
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

import { vocabEntrySchema, type VocabEntry } from "./schema/vocab";
import vocabLegalMa from "../../content/vocab/legal-ma.json";
import vocabLegalContracts from "../../content/vocab/legal-contracts.json";
import vocabLegalCorporate from "../../content/vocab/legal-corporate.json";
import vocabLegalOther from "../../content/vocab/legal-other.json";
import vocabPhrasalVerbs from "../../content/vocab/phrasal-verbs.json";
import vocabFalseFriends from "../../content/vocab/false-friends.json";
import vocabCollocations from "../../content/vocab/collocations.json";
import vocabIdioms from "../../content/vocab/idioms.json";
import vocabLinkingFormal from "../../content/vocab/linking-formal.json";
import vocabGeneral from "../../content/vocab/general.json";

const VOCAB: VocabEntry[] = z.array(vocabEntrySchema).parse([...vocabLegalMa, ...vocabLegalContracts, ...vocabLegalCorporate, ...vocabLegalOther, ...vocabPhrasalVerbs, ...vocabFalseFriends, ...vocabCollocations, ...vocabIdioms, ...vocabLinkingFormal, ...vocabGeneral]);
const VOCAB_BY_ID = new Map(VOCAB.map((e) => [e.id, e]));

export function getVocab(): VocabEntry[] {
  return VOCAB;
}

export function getVocabEntry(id: string): VocabEntry | undefined {
  return VOCAB_BY_ID.get(id);
}
