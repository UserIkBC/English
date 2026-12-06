import { z } from "zod";
import { str } from "./reading";

export const VOCAB_CATEGORIES = ["legal", "phrasal-verb", "false-friend", "collocation", "idiom", "linking-formal", "general-c1"] as const;
export type VocabCategory = (typeof VOCAB_CATEGORIES)[number];

export const LEGAL_AREAS = ["ma", "contracts", "corporate", "finance", "litigation-arbitration", "insolvency", "general"] as const;
export type LegalArea = (typeof LEGAL_AREAS)[number];

export const VOCAB_LEVELS = ["B2", "C1", "C2"] as const;

/** Words in a term that stand for any single word in a sentence (“hold someone to account”). */
const SLOTS = new Set(["someone", "somebody", "something", "sb", "sth", "one's", "oneself", "your", "yourself"]);

/** Irregular past forms of verbs that start common terms (“fell through”, “written off”). */
const IRREGULAR: Record<string, string[]> = {
  be: ["was", "were", "been"], bear: ["bore", "borne"], break: ["broke", "broken"], bring: ["brought"], buy: ["bought"],
  catch: ["caught"], come: ["came"], do: ["did", "done"], draw: ["drew", "drawn"], fall: ["fell", "fallen"],
  fight: ["fought"], find: ["found"], get: ["got", "gotten"], give: ["gave", "given"], go: ["went", "gone"], have: ["has", "had"],
  hold: ["held"], keep: ["kept"], lay: ["laid"], lead: ["led"], make: ["made"], pay: ["paid"], run: ["ran"],
  see: ["saw", "seen"], sell: ["sold"], shy: ["shied"], speak: ["spoke", "spoken"], stand: ["stood"],
  strike: ["struck"], take: ["took", "taken"], tell: ["told"], think: ["thought"], throw: ["threw", "thrown"],
  wind: ["wound"], write: ["wrote", "written"],
};

/** Articles in a term (“breach a contract”) match any determiner (“breached the contract”, “its commitment”). */
const ARTICLES = new Set(["a", "an", "the"]);
const DETERMINER = "(?:a|an|the|this|that|these|those|its|their|his|her|our|my|your|any|every|each|no)\\b";

function wordPattern(word: string): string {
  if (SLOTS.has(word.toLowerCase())) return "[\\w'’-]+";
  if (ARTICLES.has(word.toLowerCase())) return DETERMINER;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const irregular = IRREGULAR[word.toLowerCase()];
  if (irregular) return `(?:${[regularPattern(word, esc), ...irregular.map((f) => `${f}\\b`)].join("|")})`;
  return regularPattern(word, esc);
}

function regularPattern(word: string, esc: (s: string) => string): string {
  // warranty → warranties/warrantied; make → making; otherwise any suffix (puts, putting, dropped).
  if (word.length > 3 && /[^aeiou]y$/i.test(word)) return `${esc(word.slice(0, -1))}(?:y|i|ie)\\w*`;
  if (word.length > 3 && /e$/i.test(word)) return `${esc(word.slice(0, -1))}e?\\w*`;
  return `${esc(word)}\\w*`;
}

/**
 * Regular expression that finds a term in a sentence: each word may take a suffix,
 * up to two words may come between the words of the term (“put it off”),
 * case-insensitive, and the term must start at a word boundary.
 */
export function termRegex(term: string): RegExp {
  const words = term.trim().split(/\s+/).map(wordPattern);
  return new RegExp(`(?<![A-Za-z])${words.join("(?:\\s+[\\w'’-]+){0,2}\\s+")}`, "i");
}

export const vocabEntrySchema = z
  .object({
    id: z.string().regex(/^v-[a-z0-9-]+$/),
    term: str,
    category: z.enum(VOCAB_CATEGORIES),
    level: z.enum(VOCAB_LEVELS),
    /** Spanish translation. */
    translation: str,
    /** English definition. */
    definition: str,
    examples: z.array(str).min(1).max(2),
    /** English: register, UK/US differences, why it is a false friend. */
    notes: str.optional(),
    legalArea: z.enum(LEGAL_AREAS).optional(),
    /** Spanish: closest equivalent in Spanish law, with a warning when there is no exact one. */
    spanishLaw: str.optional(),
    confusables: z.array(z.string().regex(/^v-[a-z0-9-]+$/)).optional(),
    /** A hand-written sentence where the term is used wrongly, and why. */
    misuse: z.object({ sentence: str, why: str }),
  })
  .superRefine((e, ctx) => {
    const re = termRegex(e.term);
    e.examples.forEach((x, i) => {
      if (!re.test(x)) ctx.addIssue({ code: "custom", path: ["examples", i], message: `"${e.term}" does not appear in the example` });
    });
    if (!re.test(e.misuse.sentence)) ctx.addIssue({ code: "custom", path: ["misuse", "sentence"], message: `"${e.term}" does not appear in the misuse sentence` });
    if (e.category === "legal") {
      if (!e.legalArea) ctx.addIssue({ code: "custom", path: ["legalArea"], message: "legal entries need legalArea" });
      if (!e.spanishLaw) ctx.addIssue({ code: "custom", path: ["spanishLaw"], message: "legal entries need spanishLaw" });
    }
  });

export type VocabEntry = z.infer<typeof vocabEntrySchema>;
