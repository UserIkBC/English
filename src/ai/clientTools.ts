import { LISTENING_TYPES } from "@/content/schema/listening";
import { READING_TYPES } from "@/content/schema/reading";
import { getVocabEntry } from "@/content/vocabData";
import { getAttempts } from "@/progress/attempts";
import { getDb, newUid } from "@/progress/db";
import { addToDeck, removeFromDeck, type CustomWord } from "@/vocab/deck";
import { bankIdForTerm } from "@/vocab/items";
import { practiceHref, sanitizeFilters, type PracticeFilters } from "@/vocab/practice";
import { getWritings } from "@/writing/attempts";
import { progressSummary } from "./progressSummary";
import { AI_TOOLS, MAX_DECK_TERMS, type AiToolName } from "./tools";
import { SPEAKING_PARTS } from "@/content/schema/speaking";

export type PendingAction = {
  kind: "add" | "remove";
  found: { term: string; itemId: string }[];
  missing: { term: string; translation: string; example?: string }[];
};

const REFUSED = { output: { error: "I couldn't do that" } } as const;
const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** Bank and own (not deleted) words matching each term, ignoring case and extra spaces. */
export function resolveTerms(terms: string[], custom: CustomWord[]): { found: { term: string; itemId: string }[]; missing: string[] } {
  const own = new Map(custom.filter((w) => w.deletedAt == null).map((w) => [norm(w.term), w.id]));
  const found: { term: string; itemId: string }[] = [];
  const missing: string[] = [];
  for (const raw of terms) {
    const term = raw.trim();
    const itemId = bankIdForTerm(norm(term)) ?? own.get(norm(term));
    if (itemId) {
      if (!found.some((f) => f.itemId === itemId)) found.push({ term, itemId });
    } else if (term && !missing.some((m) => norm(m) === norm(term))) missing.push(term);
  }
  return { found, missing };
}

/** What a deck tool call would do, for the confirmation card. At most 20 terms; the rest are ignored. */
export function planDeckAction(kind: "add" | "remove", terms: { term: string; translation?: string; example?: string }[], custom: CustomWord[]): PendingAction {
  const capped = terms.slice(0, MAX_DECK_TERMS);
  const { found, missing } = resolveTerms(
    capped.map((t) => t.term),
    custom,
  );
  if (kind === "remove") return { kind, found, missing: [] };
  return {
    kind,
    found,
    missing: missing.flatMap((term) => {
      const t = capped.find((x) => norm(x.term) === norm(term));
      return t?.translation ? [{ term, translation: t.translation, ...(t.example ? { example: t.example } : {}) }] : [];
    }),
  };
}

const words = (n: number) => `${n} word${n === 1 ? "" : "s"}`;

/** Applies a confirmed deck action. Missing words become the user's own words, then go in the deck. */
export async function confirmDeckAction(a: PendingAction, now = Date.now()): Promise<string> {
  if (a.kind === "remove") {
    const db = await getDb();
    let n = 0;
    for (const f of a.found) {
      const card = await db?.vocabCards.get(f.itemId);
      if (card && card.removedAt == null) {
        await removeFromDeck(f.itemId, now);
        n++;
      }
    }
    return `Removed ${words(n)}.`;
  }
  for (const f of a.found) await addToDeck(f.itemId, getVocabEntry(f.itemId) ? "bank" : "mine", now);
  const db = await getDb();
  for (const m of a.missing) {
    const id = `mine:${newUid()}`;
    await db?.vocabCustom.put({ id, term: m.term, translation: m.translation, ...(m.example ? { example: m.example } : {}), updatedAt: now, deletedAt: null });
    await addToDeck(id, "mine", now);
  }
  return `Added ${words(a.found.length + a.missing.length)}.`;
}

/** The practice page with these filters, or null if none of the given filters is valid. */
export function practicePath(input: unknown): string | null {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const f = sanitizeFilters(raw);
  const kept: Partial<PracticeFilters> = {
    categories: f.categories,
    topics: f.topics,
    levels: f.levels,
    verb: f.verb,
    particle: f.particle,
    area: f.area,
  };
  const asked = ["categories", "topics", "levels", "verb", "particle", "area"].filter((k) => raw[k] != null && !(Array.isArray(raw[k]) && !(raw[k] as unknown[]).length));
  const href = practiceHref(kept);
  if (asked.length && href === "/vocab/practice") return null;
  return href;
}

/** The exam page for a skill and task type; null for an unknown type. */
export function examPath(input: unknown): string | null {
  const { skill, type } = (input ?? {}) as { skill?: unknown; type?: unknown };
  if (skill === "writing") {
    if (type == null || type === "") return "/exam/writing";
    return type === "1" || type === "2" ? `/exam/writing/${type}` : null;
  }
  if (skill === "speaking") {
    if (type == null || type === "") return "/exam/speaking";
    return typeof type === "string" && SPEAKING_PARTS.some((p) => p.id === type) ? `/exam/speaking/${type}` : null;
  }
  if (skill !== "reading" && skill !== "listening") return null;
  if (type == null || type === "") return "/exam";
  const list: readonly { id: string }[] = skill === "reading" ? READING_TYPES : LISTENING_TYPES;
  return typeof type === "string" && list.some((t) => t.id === type) ? `/exam/${skill}/${type}` : null;
}

async function myProgress(): Promise<string> {
  const db = await getDb();
  const [reviews, custom, attempts, writings] = await Promise.all([
    db ? db.vocabReviews.toArray() : [],
    db ? db.vocabCustom.toArray() : [],
    getAttempts(),
    getWritings(),
  ]);
  const termOf = (id: string) => getVocabEntry(id)?.term ?? custom.find((w) => w.id === id)?.term ?? id;
  return progressSummary({ reviews, attempts, writings, termOf });
}

const parse = (name: AiToolName, input: unknown) =>
  (AI_TOOLS[name].inputSchema as unknown as { safeParse: (x: unknown) => { success: boolean; data?: unknown } }).safeParse(input);

/**
 * Runs one of the assistant's tool calls in the app. Deck changes wait for the user's
 * confirmation (`pending`); anything invalid is refused without side effects.
 */
export async function handleToolCall(
  call: { toolName: string; input: unknown },
  deps: { navigate(path: string): void; askConfirm(a: PendingAction): void },
): Promise<{ output: unknown } | { pending: true }> {
  if (!(call.toolName in AI_TOOLS)) return REFUSED;
  const name = call.toolName as AiToolName;
  const parsed = parse(name, call.input);
  if (!parsed.success) return REFUSED;
  const input = parsed.data as Record<string, unknown>;

  switch (name) {
    case "addToDeck":
    case "removeFromDeck": {
      const db = await getDb();
      const custom = db ? await db.vocabCustom.toArray() : [];
      const terms = name === "addToDeck" ? (input.terms as PendingAction["missing"]) : (input.terms as string[]).map((term) => ({ term }));
      deps.askConfirm(planDeckAction(name === "addToDeck" ? "add" : "remove", terms, custom));
      return { pending: true };
    }
    case "startPractice": {
      const path = practicePath(input.filters);
      if (!path) return REFUSED;
      deps.navigate(path);
      return { output: { opened: path } };
    }
    case "openExamTask": {
      const path = examPath(input);
      if (!path) return REFUSED;
      deps.navigate(path);
      return { output: { opened: path } };
    }
    case "getMyProgress":
      return { output: { summary: await myProgress() } };
    case "showQuiz":
      return { output: { shown: true } };
  }
}
