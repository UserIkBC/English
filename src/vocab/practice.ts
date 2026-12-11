import { LEGAL_AREAS, PARTICLES, phrasalParts, TOPICS, VOCAB_CATEGORIES, VOCAB_LEVELS, type LegalArea, type Topic, type VocabCategory } from "@/content/schema/vocab";
import { getVocab } from "@/content/vocabData";
import type { VocabItem } from "./items";
import { applicableModes, buildQuestion, type Mode, type Question } from "./questions";

export type DeckFilter = "any" | "in" | "out";
export type VocabLevel = (typeof VOCAB_LEVELS)[number];
export const PRACTICE_COUNTS = [10, 20, 30, 50] as const;
export type PracticeCount = (typeof PRACTICE_COUNTS)[number];

export type PracticeFilters = {
  categories: VocabCategory[];
  topics: Topic[];
  levels: VocabLevel[];
  verb: string | null;
  particle: string | null;
  area: LegalArea | null;
  deck: DeckFilter;
  search: string;
  includeOwn: boolean;
  count: PracticeCount;
  modes: Mode[];
  /** Only these items (a note's words); every other filter is ignored. Comes only from a link. */
  ids: string[];
};

export const ALL_MODES: Mode[] = ["flip-en", "flip-es", "choice", "match", "type", "gap", "context", "distinguish", "particle", "form"];

export const DEFAULT_FILTERS: PracticeFilters = {
  categories: [],
  topics: [],
  levels: [],
  verb: null,
  particle: null,
  area: null,
  deck: "any",
  search: "",
  includeOwn: false,
  count: 10,
  modes: ALL_MODES,
  ids: [],
};

const pickList = <T extends string>(raw: unknown, allowed: readonly T[]): T[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((x): x is T => typeof x === "string" && (allowed as readonly string[]).includes(x)))] : [];
let bankVerbs: Set<string> | null = null;
/** Verbs that start a phrasal verb in the bank. */
const knownVerbs = () => (bankVerbs ??= new Set(getVocab().filter((e) => e.category === "phrasal-verb").map((e) => phrasalParts(e.term).verb)));
const verbOf = (raw: unknown): string | null => (typeof raw === "string" && knownVerbs().has(raw) ? raw : null);
const particleOf = (raw: unknown): string | null => (typeof raw === "string" && (PARTICLES as readonly string[]).includes(raw) ? raw : null);

/** Merges a stored or hand-built value over the defaults, dropping anything unknown or of the wrong type. */
export function sanitizeFilters(raw: unknown): PracticeFilters {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_FILTERS };
  const r = raw as Record<string, unknown>;
  const modes = pickList(r.modes, ALL_MODES);
  return {
    categories: pickList(r.categories, VOCAB_CATEGORIES),
    topics: pickList(r.topics, TOPICS),
    levels: pickList(r.levels, VOCAB_LEVELS),
    verb: verbOf(r.verb),
    particle: particleOf(r.particle),
    area: typeof r.area === "string" && (LEGAL_AREAS as readonly string[]).includes(r.area) ? (r.area as LegalArea) : null,
    deck: r.deck === "in" || r.deck === "out" ? r.deck : "any",
    search: typeof r.search === "string" ? r.search.slice(0, 100) : "",
    includeOwn: r.includeOwn === true,
    count: (PRACTICE_COUNTS as readonly unknown[]).includes(r.count) ? (r.count as PracticeCount) : 10,
    modes: modes.length ? modes : ALL_MODES,
    ids: Array.isArray(r.ids) ? [...new Set(r.ids.filter((x): x is string => typeof x === "string" && /^[\w:.\- ']{1,120}$/.test(x)))].slice(0, 100) : [],
  };
}

/**
 * Items that pass every filter. Own and story words only pass category, search and deck filters.
 * Verb and particle count only while phrasal verbs can be chosen, and legal area only while Legal is,
 * the same rule that shows or hides those controls.
 */
export function matchPractice(items: VocabItem[], deckIds: Set<string>, filters: PracticeFilters): VocabItem[] {
  const phrasal = filters.categories.length === 0 || filters.categories.includes("phrasal-verb");
  const f: PracticeFilters = {
    ...filters,
    verb: phrasal ? filters.verb : null,
    particle: phrasal ? filters.particle : null,
    area: filters.categories.includes("legal") ? filters.area : null,
  };
  if (f.ids.length) {
    const wanted = new Set(f.ids);
    return items.filter((it) => wanted.has(it.id));
  }
  const q = f.search.trim().toLowerCase();
  return items.filter((it) => {
    const own = it.source !== "bank";
    if (own) {
      if (!f.includeOwn) return false;
      if (f.topics.length || f.levels.length || f.verb || f.particle || f.area) return false;
    }
    if (f.categories.length && !f.categories.includes(it.category)) return false;
    if (q && !it.term.toLowerCase().includes(q) && !it.translation.toLowerCase().includes(q)) return false;
    if (f.deck === "in" && !deckIds.has(it.id)) return false;
    if (f.deck === "out" && deckIds.has(it.id)) return false;
    if (own) return true;
    if (f.topics.length && !f.topics.some((t) => it.topics?.includes(t))) return false;
    if (f.levels.length && !f.levels.includes(it.level)) return false;
    if (f.area && it.legalArea !== f.area) return false;
    if (f.verb || f.particle) {
      if (it.category !== "phrasal-verb") return false;
      const parts = phrasalParts(it.term);
      if (f.verb && parts.verb !== f.verb) return false;
      if (f.particle && !parts.particles.includes(f.particle)) return false;
    }
    return true;
  });
}

const sortCounts = (m: Map<string, number>): [string, number][] => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

/** Verb and particle options (with counts) among the phrasal verbs that match the other filters. */
export function practiceFacets(items: VocabItem[], deckIds: Set<string>, f: PracticeFilters) {
  const verbs = new Map<string, number>();
  const particles = new Map<string, number>();
  for (const it of matchPractice(items, deckIds, { ...f, verb: null, particle: null })) {
    if (it.category !== "phrasal-verb") continue;
    const p = phrasalParts(it.term);
    verbs.set(p.verb, (verbs.get(p.verb) ?? 0) + 1);
    for (const x of new Set(p.particles)) particles.set(x, (particles.get(x) ?? 0) + 1);
  }
  return { verbs: sortCounts(verbs), particles: sortCounts(particles) };
}

export type PracticeStep = { item: VocabItem; question: Question };

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A session over the matched items: each at most once, up to f.count, each with a random mode it fits among f.modes. */
export function buildPractice(matched: VocabItem[], f: PracticeFilters, pool: VocabItem[], rng: () => number): { steps: PracticeStep[]; skipped: number } {
  const chosen = new Set(f.modes);
  let skipped = 0;
  const fitting: { item: VocabItem; modes: Mode[] }[] = [];
  for (const item of matched) {
    const modes = applicableModes(item).filter((m) => chosen.has(m));
    if (modes.length) fitting.push({ item, modes });
    else skipped++;
  }
  const steps = shuffle(fitting, rng)
    .slice(0, f.count)
    .map(({ item, modes }) => ({ item, question: buildQuestion(item, modes[Math.floor(rng() * modes.length)], pool, rng) }));
  return { steps, skipped };
}

/** Filters given in the URL (?category=a,b&topic=…&level=…&verb=…&particle=…&area=…); unknown values are dropped. */
export function parsePracticeParams(p: URLSearchParams): Partial<PracticeFilters> {
  const list = (k: string) => (p.get(k) ?? "").split(",").filter(Boolean);
  const s = sanitizeFilters({
    categories: list("category"),
    topics: list("topic"),
    levels: list("level"),
    verb: p.get("verb"),
    particle: p.get("particle"),
    area: p.get("area"),
    ids: list("ids"),
  });
  const out: Partial<PracticeFilters> = {};
  if (s.categories.length) out.categories = s.categories;
  if (s.topics.length) out.topics = s.topics;
  if (s.levels.length) out.levels = s.levels;
  if (s.verb) out.verb = s.verb;
  if (s.particle) out.particle = s.particle;
  if (s.area) out.area = s.area;
  if (s.ids.length) out.ids = s.ids;
  return out;
}

/**
 * Filters to open the practice page with. A link that brings filters decides them all
 * (so "Health" shows every health entry); the remembered session options stay.
 */
export function initialFilters(saved: unknown, params: URLSearchParams): PracticeFilters {
  const stored = sanitizeFilters(saved);
  const fromUrl = parsePracticeParams(params);
  if (Object.keys(fromUrl).length === 0) return stored;
  const { count, modes, includeOwn } = stored;
  return sanitizeFilters({ ...DEFAULT_FILTERS, count, modes, includeOwn: includeOwn || !!fromUrl.ids, ...fromUrl });
}

/** Link to the practice page with the given filters already chosen. */
export function practiceHref(f: Partial<PracticeFilters>): string {
  const p = new URLSearchParams();
  if (f.categories?.length) p.set("category", f.categories.join(","));
  if (f.topics?.length) p.set("topic", f.topics.join(","));
  if (f.levels?.length) p.set("level", f.levels.join(","));
  if (f.verb) p.set("verb", f.verb);
  if (f.particle) p.set("particle", f.particle);
  if (f.area) p.set("area", f.area);
  const q = p.toString().replace(/%2C/g, ",");
  return q ? `/vocab/practice?${q}` : "/vocab/practice";
}
