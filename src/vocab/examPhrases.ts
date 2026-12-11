import { getVocab } from "@/content/vocabData";
import { PHRASE_SECTIONS, termRegex, type PhraseSection, type VocabEntry } from "@/content/schema/vocab";

export type ExamPhrase = VocabEntry & { section: PhraseSection; use: string };

export const SECTION_LABEL: Record<PhraseSection, string> = { email: "Writing Part 1 · Email", essay: "Writing Part 2 · Essay", speaking: "Speaking" };

export function examPhrases(): ExamPhrase[] {
  return getVocab().filter((e): e is ExamPhrase => e.category === "exam-phrase" && !!e.section && !!e.use);
}

/** Phrases by exam section, then by what they are for, in the order of the content file. */
export function phraseGroups(): { section: PhraseSection; uses: { use: string; phrases: ExamPhrase[] }[] }[] {
  const all = examPhrases();
  return PHRASE_SECTIONS.map((section) => {
    const uses: { use: string; phrases: ExamPhrase[] }[] = [];
    for (const p of all.filter((x) => x.section === section)) {
      const g = uses.find((u) => u.use === p.use);
      if (g) g.phrases.push(p);
      else uses.push({ use: p.use, phrases: [p] });
    }
    return { section, uses };
  });
}

/** The useful exam phrases that appear in a text (your writing or a transcript). */
export function phrasesUsed(text: string): ExamPhrase[] {
  return examPhrases().filter((p) => termRegex(p.term).test(text));
}
