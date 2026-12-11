import { z } from "zod";
import sentences from "../../content/pronunciation/sentences.json";
import { pronunciationItemSchema, type PronunciationItem } from "./schema/pronunciation";
import type { ListeningItem } from "./schema/listening";

const ITEMS: PronunciationItem[] = z.array(pronunciationItemSchema).parse(sentences);

export function getPronunciationItems(): PronunciationItem[] {
  return ITEMS;
}

export function getPronunciationItem(id: string): PronunciationItem | undefined {
  return ITEMS.find((i) => i.id === id);
}

/** The sentence as a one-clip recording, so the Listening audio pipeline (Kokoro) generates its audio too. */
export function pronunciationClips(item: PronunciationItem): Pick<ListeningItem, "id" | "clips"> {
  return { id: item.id, clips: [{ segments: [{ speaker: "Speaker", voice: item.voice, text: item.text }] }] };
}
