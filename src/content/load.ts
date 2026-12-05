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
