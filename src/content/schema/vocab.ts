import { z } from "zod";
import { str } from "./reading";

export const VOCAB_CATEGORIES = [
  "legal",
  "phrasal-verb",
  "false-friend",
  "collocation",
  "idiom",
  "linking-formal",
  "general-c1",
  "confusable",
  "dependent-preposition",
  "word-formation",
  "exam-phrase",
] as const;
export type VocabCategory = (typeof VOCAB_CATEGORIES)[number];

export const LEGAL_AREAS = ["ma", "contracts", "corporate", "finance", "litigation-arbitration", "insolvency", "general"] as const;
export type LegalArea = (typeof LEGAL_AREAS)[number];

/** Which part of the exam a useful phrase is for. */
export const PHRASE_SECTIONS = ["email", "essay", "speaking"] as const;
export type PhraseSection = (typeof PHRASE_SECTIONS)[number];

export const VOCAB_LEVELS = ["B2", "C1", "C2"] as const;

export const TOPICS = [
  "work-business",
  "money",
  "law",
  "communication",
  "emotions-character",
  "relationships",
  "society-politics",
  "health",
  "technology",
  "travel-daily-life",
] as const;
export type Topic = (typeof TOPICS)[number];

/** Closed list of particles that make a phrasal verb; may be extended with real particles only. */
export const PARTICLES = [
  "up", "down", "off", "out", "in", "on", "over", "through", "away", "back", "across", "along", "around", "about", "by",
  "for", "into", "after", "ahead", "apart", "forward", "together", "with", "aside", "round", "from", "to", "at", "under", "behind",
] as const;

/** Prepositions that close a dependent-preposition entry ("rely on", "aware of"). */
export const PREPOSITIONS = ["on", "of", "to", "for", "with", "in", "at", "about", "from", "by", "into", "against", "over", "between"] as const;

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

/** Verb (first word) and particles (later words from PARTICLES, object slots ignored) of a phrasal verb. */
export function phrasalParts(term: string): { verb: string; particles: string[] } {
  const [verb = "", ...rest] = term.trim().toLowerCase().split(/\s+/);
  const particles = rest.filter((w) => !SLOTS.has(w) && (PARTICLES as readonly string[]).includes(w));
  return { verb, particles };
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
    /** 1–3 topics; legal entries include "law". */
    topics: z.array(z.enum(TOPICS)).min(1).max(3),
    /** word-formation only: the root given in capitals in the exercise ("decide" for "indecisive"). */
    root: str.optional(),
    /** word-formation only: other forms of the word family. */
    family: z.array(str).optional(),
    /** exam-phrase only: the part of the exam and what the phrase does ("Opening a formal email"). */
    section: z.enum(PHRASE_SECTIONS).optional(),
    use: str.optional(),
  })
  .superRefine((e, ctx) => {
    const re = termRegex(e.term);
    e.examples.forEach((x, i) => {
      if (!re.test(x)) ctx.addIssue({ code: "custom", path: ["examples", i], message: `"${e.term}" does not appear in the example` });
    });
    if (!re.test(e.misuse.sentence)) ctx.addIssue({ code: "custom", path: ["misuse", "sentence"], message: `"${e.term}" does not appear in the misuse sentence` });
    const fail = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (e.category === "legal" && e.topics && !e.topics.includes("law")) fail("topics", "legal entries need the law topic");
    if (e.category === "phrasal-verb" && phrasalParts(e.term).particles.length === 0) fail("term", "phrasal verbs need a particle");
    if (e.category === "word-formation" && !e.root) fail("root", "word-formation entries need root");
    if (e.category !== "word-formation" && (e.root || e.family)) fail("root", "root is only for word-formation");
    if (e.category === "exam-phrase" && (!e.section || !e.use)) fail("section", "exam phrases need section and use");
    if (e.category !== "exam-phrase" && (e.section || e.use)) fail("section", "section and use are only for exam phrases");
    if (e.category === "confusable" && !e.confusables?.length) fail("confusables", "confusable entries need confusables");
    if (e.category === "dependent-preposition") {
      const last = e.term.trim().toLowerCase().split(/\s+/).pop() ?? "";
      if (!(PREPOSITIONS as readonly string[]).includes(last)) fail("term", "must end in a preposition");
    }
    if (e.category === "legal") {
      if (!e.legalArea) ctx.addIssue({ code: "custom", path: ["legalArea"], message: "legal entries need legalArea" });
      if (!e.spanishLaw) ctx.addIssue({ code: "custom", path: ["spanishLaw"], message: "legal entries need spanishLaw" });
    }
  });

export type VocabEntry = z.infer<typeof vocabEntrySchema>;
