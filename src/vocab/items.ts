import type { Story, StoryExpression, ExpressionType } from "@/content/schema/story";
import type { LegalArea, Topic, VocabCategory, VocabEntry } from "@/content/schema/vocab";
import { VOCAB_CATEGORIES } from "@/content/schema/vocab";
import { getVocab, getVocabEntry } from "@/content/vocabData";
import { addToDeck, type CustomWord } from "./deck";
import type { Level } from "./srs";
import { getDb } from "@/progress/db";
import type { ExtraExample } from "./extraExamples";

export type VocabItem = {
  id: string;
  term: string;
  category: VocabCategory;
  level: "B2" | "C1" | "C2";
  translation: string;
  definition?: string;
  examples: string[];
  notes?: string;
  legalArea?: LegalArea;
  spanishLaw?: string;
  misuse?: { sentence: string; why: string };
  confusables?: string[];
  topics?: Topic[];
  root?: string;
  family?: string[];
  source: "bank" | "story" | "mine";
  maxLevel: Level;
};

const STORY_CATEGORY: Record<ExpressionType, VocabCategory> = {
  "phrasal verb": "phrasal-verb",
  idiom: "idiom",
  collocation: "collocation",
  "false friend": "false-friend",
  legal: "legal",
  word: "general-c1",
};

export function storyItemId(storyId: string, text: string): string {
  return `story:${storyId}:${text.toLowerCase()}`;
}

export const isStoryItemId = (id: string) => id.startsWith("story:");

let byTerm: Map<string, string> | null = null;

/** Lower-cased term → id of the first entry with that term, in bank order. */
export function firstIdByTerm(entries: { id: string; term: string }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const e of entries) if (!map.has(e.term.toLowerCase())) map.set(e.term.toLowerCase(), e.id);
  return map;
}

export function bankIdForTerm(term: string): string | undefined {
  byTerm ??= firstIdByTerm(getVocab());
  return byTerm.get(term.trim().toLowerCase());
}

function itemFromBank(e: VocabEntry): VocabItem {
  return { ...e, source: "bank", maxLevel: "use" };
}

const clampLevel = (l: string): VocabItem["level"] => (l === "C1" || l === "C2" ? l : "B2");

/** The sentence of the story that contains the expression (paragraphs split on ". "). */
function storySentence(story: Story, text: string): string | undefined {
  const needle = text.toLowerCase();
  for (const p of story.paragraphs) {
    const parts = p.split(". ");
    const hit = parts.findIndex((s) => s.toLowerCase().includes(needle));
    if (hit >= 0) {
      const s = parts[hit].trim();
      return /[.!?"”]$/.test(s) ? s : `${s}.`;
    }
  }
  return undefined;
}

export function itemFromStory(story: Story, expression: StoryExpression): VocabItem {
  const sentence = storySentence(story, expression.text);
  return {
    id: storyItemId(story.id, expression.text),
    term: expression.text,
    category: STORY_CATEGORY[expression.type],
    level: clampLevel(story.level),
    translation: expression.translation,
    definition: expression.definition,
    examples: [sentence, expression.example].filter((s): s is string => Boolean(s)),
    source: "story",
    maxLevel: "recall",
  };
}

export function itemFromCustom(w: CustomWord): VocabItem {
  const category = (VOCAB_CATEGORIES as readonly string[]).includes(w.category ?? "") ? (w.category as VocabCategory) : "general-c1";
  return {
    id: w.id,
    term: w.term,
    category,
    level: "C1",
    translation: w.translation,
    definition: w.definition,
    // Story-derived words keep the story's second example in `notes`.
    examples: [w.example, isStoryItemId(w.id) ? w.notes : undefined].filter((s): s is string => Boolean(s)),
    notes: isStoryItemId(w.id) ? undefined : w.notes,
    source: isStoryItemId(w.id) ? "story" : "mine",
    maxLevel: w.example ? "recall" : "recognise",
  };
}

/**
 * Bank entries by id, plus the user's own and story-derived words (stored in vocabCustom).
 * Saved AI examples (not deleted) go after each word's own examples.
 */
export function resolveItems(ids: string[], custom: CustomWord[], extras: ExtraExample[] = []): Map<string, VocabItem> {
  const customById = new Map(custom.filter((w) => w.deletedAt == null).map((w) => [w.id, w]));
  const out = new Map<string, VocabItem>();
  for (const id of ids) {
    const bank = getVocabEntry(id);
    if (bank) out.set(id, itemFromBank(bank));
    else {
      const w = customById.get(id);
      if (w) out.set(id, itemFromCustom(w));
    }
  }
  for (const e of extras) {
    const it = out.get(e.itemId);
    if (it && e.deletedAt == null && !it.examples.includes(e.sentence)) out.set(e.itemId, { ...it, examples: [...it.examples, e.sentence] });
  }
  return out;
}

/**
 * Adds a story expression to the deck: the bank entry if the term exists there,
 * otherwise a story-derived word saved in vocabCustom (so it syncs with the account).
 */
export async function addStoryExpression(story: Story, expression: StoryExpression, now = Date.now()): Promise<string> {
  const origin = `story:${story.id}`;
  const bankId = bankIdForTerm(expression.text);
  if (bankId) {
    await addToDeck(bankId, origin, now);
    return bankId;
  }
  const item = itemFromStory(story, expression);
  const db = await getDb();
  if (db) {
    await db.vocabCustom.put({
      id: item.id,
      term: item.term,
      translation: item.translation,
      definition: item.definition,
      category: item.category,
      example: item.examples[0],
      notes: item.examples[1],
      updatedAt: now,
      deletedAt: null,
    });
  }
  await addToDeck(item.id, origin, now);
  return item.id;
}
