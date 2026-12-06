import { termRegex } from "@/content/schema/vocab";
import { getVocab, getVocabEntry } from "@/content/vocabData";
import type { VocabItem } from "./items";
import { LEVELS, type Level } from "./srs";

export type Mode = "flip-en" | "flip-es" | "choice" | "match" | "type" | "gap" | "context" | "distinguish";

export type Question =
  | { mode: "flip-en" | "flip-es"; front: string; back: string }
  | { mode: "choice"; prompt: string; options: string[]; answer: number }
  | { mode: "match"; pairs: { term: string; translation: string }[] }
  | { mode: "type"; prompt: string; accepted: string[] }
  | { mode: "gap"; masked: string; accepted: string[] }
  | { mode: "context"; options: string[]; answer: number; why: string }
  | { mode: "distinguish"; sentence: string; options: string[]; answer: number };

export const BLANK = "_____";

function modesAt(level: Level, item: VocabItem): Mode[] {
  if (level === "recognise") return ["flip-en", "flip-es", "choice", "match"];
  if (level === "recall") return item.examples.length ? ["type", "gap"] : ["type"];
  const out: Mode[] = [];
  if (item.misuse && item.examples.length) out.push("context");
  if (item.confusables?.some((c) => getVocabEntry(c)) && item.examples.length) out.push("distinguish");
  return out;
}

/** Modes available for the item at the given level; falls back to the level below when none apply. */
export function modesFor(level: Level, item: VocabItem): Mode[] {
  for (let i = LEVELS.indexOf(level); i >= 0; i--) {
    const modes = modesAt(LEVELS[i], item);
    if (modes.length) return modes;
  }
  return ["flip-en"];
}

export function maskTerm(sentence: string, term: string): { masked: string; answer: string } | null {
  const m = termRegex(term).exec(sentence);
  if (!m) return null;
  return { masked: sentence.slice(0, m.index) + BLANK + sentence.slice(m.index + m[0].length), answer: m[0] };
}

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Lite = { id: string; term: string; translation: string; category: string };

/** Distractors: same category from the pool first, then any pool item, then the bank. Never duplicates. */
function distractors(item: VocabItem, pool: VocabItem[], n: number, rng: () => number): Lite[] {
  const seen = new Set([item.term.toLowerCase()]);
  const out: Lite[] = [];
  const take = (cands: Lite[]) => {
    for (const c of shuffle(cands, rng)) {
      if (out.length >= n) return;
      const k = c.term.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(c);
    }
  };
  take(pool.filter((p) => p.category === item.category));
  take(pool);
  take(getVocab().filter((e) => e.category === item.category));
  take(getVocab());
  return out;
}

function placeAnswer<T>(answer: T, others: T[], rng: () => number): { options: T[]; answer: number } {
  const options = shuffle([answer, ...others], rng);
  return { options, answer: options.indexOf(answer) };
}

export function buildQuestion(item: VocabItem, mode: Mode, pool: VocabItem[], rng: () => number): Question {
  const example = item.examples[0] ?? "";
  switch (mode) {
    case "flip-en":
      return { mode, front: item.term, back: item.translation };
    case "flip-es":
      return { mode, front: item.translation, back: item.term };
    case "choice": {
      const prompt = item.definition ?? item.translation;
      const { options, answer } = placeAnswer(item.term, distractors(item, pool, 3, rng).map((d) => d.term), rng);
      return { mode, prompt, options, answer };
    }
    case "match": {
      const pairs = shuffle(
        [item, ...distractors(item, pool, 4, rng)].map((d) => ({ term: d.term, translation: d.translation })),
        rng,
      );
      return { mode, pairs };
    }
    case "type":
      return { mode, prompt: item.definition ? `${item.translation} — ${item.definition}` : item.translation, accepted: [item.term] };
    case "gap": {
      const m = maskTerm(example, item.term);
      if (!m) return { mode: "type", prompt: item.translation, accepted: [item.term] };
      return { mode, masked: m.masked, accepted: [m.answer, item.term] };
    }
    case "context": {
      const { options, answer } = placeAnswer(example, item.misuse ? [item.misuse.sentence] : [], rng);
      return { mode, options, answer, why: item.misuse?.why ?? "" };
    }
    case "distinguish": {
      const m = maskTerm(example, item.term);
      const others = (item.confusables ?? []).map((c) => getVocabEntry(c)?.term).filter((t): t is string => Boolean(t));
      const { options, answer } = placeAnswer(item.term, [...new Set(others)].filter((t) => t !== item.term).slice(0, 3), rng);
      return { mode, sentence: m ? m.masked : example, options, answer };
    }
  }
}

const normalise = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[.!?,;:]+$/, "")
    .replace(/\s+/g, " ")
    .trim();

export function isCorrectTyped(input: string, accepted: string[]): boolean {
  const n = normalise(input);
  return n.length > 0 && accepted.some((a) => normalise(a) === n);
}
