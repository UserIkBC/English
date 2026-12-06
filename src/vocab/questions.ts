import { PARTICLES, PREPOSITIONS, phrasalParts, termRegex } from "@/content/schema/vocab";
import { getVocab, getVocabEntry } from "@/content/vocabData";
import type { VocabItem } from "./items";
import { LEVELS, type Level } from "./srs";

export type Mode = "flip-en" | "flip-es" | "choice" | "match" | "type" | "gap" | "context" | "distinguish" | "particle" | "form";

export type Question =
  | { mode: "flip-en" | "flip-es"; front: string; back: string }
  | { mode: "choice"; prompt: string; options: string[]; answer: number }
  | { mode: "match"; pairs: { term: string; translation: string }[] }
  | { mode: "type"; prompt: string; accepted: string[] }
  | { mode: "gap"; masked: string; accepted: string[] }
  | { mode: "context"; options: string[]; answer: number; why: string }
  | { mode: "distinguish"; sentence: string; options: string[]; answer: number }
  | { mode: "particle"; masked: string; options: string[]; answer: number }
  | { mode: "form"; masked: string; accepted: string[] };

export const BLANK = "_____";

/** The particle a "particle" question blanks: the last particle of a phrasal verb, the closing preposition otherwise. */
function targetParticle(item: VocabItem): string | null {
  if (item.category === "phrasal-verb") return phrasalParts(item.term).particles.at(-1) ?? null;
  if (item.category === "dependent-preposition") return item.term.trim().toLowerCase().split(/\s+/).at(-1) ?? null;
  return null;
}

/** Blanks the target particle as a whole word inside the span where the term appears; null if it cannot be found. */
export function locateParticle(sentence: string, item: VocabItem): { masked: string; answer: string } | null {
  const particle = targetParticle(item);
  if (!particle) return null;
  const m = termRegex(item.term).exec(sentence);
  if (!m) return null;
  const words = [...m[0].matchAll(/[A-Za-z]+/g)].filter((w) => w[0].toLowerCase() === particle);
  const last = words.at(-1);
  if (!last || last.index === undefined) return null;
  const at = m.index + last.index;
  return { masked: sentence.slice(0, at) + BLANK + sentence.slice(at + last[0].length), answer: last[0] };
}

const firstExample = <T>(item: VocabItem, build: (sentence: string) => T | null): T | null => {
  for (const x of item.examples) {
    const r = build(x);
    if (r) return r;
  }
  return null;
};

/** Every mode that can really be built for the item, whatever its level. */
export function applicableModes(item: VocabItem): Mode[] {
  const out: Mode[] = ["flip-en", "flip-es", "choice", "match", "type"];
  const maskable = firstExample(item, (x) => maskTerm(x, item.term)) !== null;
  if (maskable) out.push("gap");
  if (item.misuse && item.examples.length) out.push("context");
  if (item.confusables?.some((c) => getVocabEntry(c)) && item.examples.length) out.push("distinguish");
  if (firstExample(item, (x) => locateParticle(x, item))) out.push("particle");
  if (item.category === "word-formation" && item.root && maskable) out.push("form");
  return out;
}

function modesAt(level: Level, item: VocabItem): Mode[] {
  const can = new Set(applicableModes(item));
  const wanted: Mode[] =
    level === "recognise"
      ? ["flip-en", "flip-es", "choice", "match"]
      : level === "recall"
        ? item.category === "word-formation"
          ? ["type", "form"]
          : ["type", "gap", "particle"]
        : ["context", "distinguish"];
  return wanted.filter((m) => can.has(m));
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
      const m = firstExample(item, (x) => maskTerm(x, item.term));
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
    case "particle": {
      const m = firstExample(item, (x) => locateParticle(x, item));
      if (!m) return { mode: "type", prompt: item.translation, accepted: [item.term] };
      const list: readonly string[] = item.category === "dependent-preposition" ? PREPOSITIONS : PARTICLES;
      const correct = m.answer.toLowerCase();
      const terms = new Set(getVocab().map((e) => e.term.toLowerCase()));
      const words = item.term.toLowerCase().split(" ");
      const at = words.lastIndexOf(correct);
      /** A wrong option must not make another bank term ("fill out" beside "fill in"). */
      const alsoRight = (p: string) => at >= 0 && terms.has([...words.slice(0, at), p, ...words.slice(at + 1)].join(" "));
      const others = shuffle(list.filter((p) => p !== correct && !alsoRight(p)), rng).slice(0, 3);
      const { options, answer } = placeAnswer(correct, others, rng);
      return { mode, masked: m.masked, options, answer };
    }
    case "form": {
      const m = firstExample(item, (x) => maskTerm(x, item.term));
      if (!m || !item.root) return { mode: "type", prompt: item.translation, accepted: [item.term] };
      return { mode, masked: m.masked.replace(BLANK, `${BLANK} (${item.root.toUpperCase()})`), accepted: [m.answer] };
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
