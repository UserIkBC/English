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
