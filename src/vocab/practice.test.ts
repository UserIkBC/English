import { describe, expect, it } from "vitest";
import type { VocabItem } from "./items";
import { buildPractice, DEFAULT_FILTERS, initialFilters, matchPractice, parsePracticeParams, practiceFacets, practiceHref, sanitizeFilters, type PracticeFilters } from "./practice";

const it_ = (over: Partial<VocabItem>): VocabItem => ({
  id: "v-x",
  term: "x",
  category: "collocation",
  level: "C1",
  translation: "x",
  examples: [],
  source: "bank",
  maxLevel: "use",
  topics: ["work-business"],
  ...over,
});

const items: VocabItem[] = [
  it_({ id: "v-pv-get-on", term: "get on", category: "phrasal-verb", examples: ["They get on well."], topics: ["relationships"] }),
  it_({ id: "v-pv-get-by", term: "get by", category: "phrasal-verb", examples: ["We get by on little."], topics: ["money"], level: "B2" }),
  it_({ id: "v-pv-put-off", term: "put off", category: "phrasal-verb", examples: ["They put it off."], topics: ["work-business"] }),
  it_({ id: "v-col-meet-a-deadline", term: "meet a deadline", translation: "cumplir un plazo", topics: ["work-business"], level: "C2" }),
  it_({ id: "v-legal-x", term: "warranty", category: "legal", legalArea: "ma", topics: ["law"] }),
  it_({ id: "mine:1", term: "gavel", translation: "mazo", category: "general-c1", source: "mine", topics: undefined }),
];

const f = (over: Partial<PracticeFilters> = {}): PracticeFilters => ({ ...DEFAULT_FILTERS, ...over });
const ids = (xs: VocabItem[]) => xs.map((x) => x.id).sort();
let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("matchPractice", () => {
  it("empty filter arrays mean all (bank only without includeOwn)", () => {
    expect(ids(matchPractice(items, new Set(), f()))).toEqual(ids(items.filter((x) => x.source === "bank")));
  });

  it("verb filter keeps only phrasal verbs with that verb", () => {
    expect(ids(matchPractice(items, new Set(), f({ verb: "get" })))).toEqual(["v-pv-get-by", "v-pv-get-on"]);
    expect(ids(matchPractice(items, new Set(), f({ particle: "off" })))).toEqual(["v-pv-put-off"]);
  });

  it("combines category, topic, level, area and search", () => {
    expect(ids(matchPractice(items, new Set(), f({ categories: ["phrasal-verb"], topics: ["money"] })))).toEqual(["v-pv-get-by"]);
    expect(ids(matchPractice(items, new Set(), f({ levels: ["C2"] })))).toEqual(["v-col-meet-a-deadline"]);
    expect(ids(matchPractice(items, new Set(), f({ categories: ["legal"], area: "ma" })))).toEqual(["v-legal-x"]);
    expect(ids(matchPractice(items, new Set(), f({ search: "PLAZO" })))).toEqual(["v-col-meet-a-deadline"]);
  });

  it("own words are included with includeOwn but excluded by a topic filter", () => {
    expect(ids(matchPractice(items, new Set(), f({ includeOwn: true, categories: ["general-c1"] })))).toEqual(["mine:1"]);
    expect(ids(matchPractice(items, new Set(), f({ includeOwn: true, topics: ["work-business"] })))).not.toContain("mine:1");
    expect(ids(matchPractice(items, new Set(), f({ includeOwn: true, levels: ["C1"] })))).not.toContain("mine:1");
  });

  it("deck filter keeps cards in or out of the active deck", () => {
    const deck = new Set(["v-pv-get-on"]);
    expect(ids(matchPractice(items, deck, f({ deck: "in" })))).toEqual(["v-pv-get-on"]);
    expect(ids(matchPractice(items, deck, f({ deck: "out" })))).not.toContain("v-pv-get-on");
  });
});

describe("filters hidden by the type selection", () => {
  it("verb and particle only apply when phrasal verbs are chosen (or no type is)", () => {
    expect(ids(matchPractice(items, new Set(), f({ categories: ["collocation"], verb: "get" })))).toEqual(["v-col-meet-a-deadline"]);
    expect(ids(matchPractice(items, new Set(), f({ categories: ["collocation"], particle: "off" })))).toEqual(["v-col-meet-a-deadline"]);
  });

  it("legal area only applies when Legal is chosen", () => {
    expect(ids(matchPractice(items, new Set(), f({ categories: ["collocation"], area: "ma" })))).toEqual(["v-col-meet-a-deadline"]);
    expect(ids(matchPractice(items, new Set(), f({ categories: ["legal"], area: "ma" })))).toEqual(["v-legal-x"]);
  });
});

describe("practiceFacets", () => {
  it("counts verbs and particles ignoring the current verb and particle", () => {
    const facets = practiceFacets(items, new Set(), f({ verb: "put", particle: "off" }));
    expect(facets.verbs).toEqual([
      ["get", 2],
      ["put", 1],
    ]);
    expect(facets.particles).toEqual([
      ["by", 1],
      ["off", 1],
      ["on", 1],
    ]);
  });
});

describe("buildPractice", () => {
  it("never repeats an item and caps at count", () => {
    const many = Array.from({ length: 30 }, (_, i) => it_({ id: `v-col-${i}`, term: `term ${i}` }));
    const { steps } = buildPractice(many, f({ count: 10 }), many, rng);
    expect(steps).toHaveLength(10);
    expect(new Set(steps.map((s) => s.item.id)).size).toBe(10);
  });

  it("uses only the chosen modes", () => {
    const { steps } = buildPractice(items.slice(0, 3), f({ modes: ["flip-en"] }), items, rng);
    expect(steps.every((s) => s.question.mode === "flip-en")).toBe(true);
  });

  it("skips items with no fitting mode", () => {
    const matched = items.slice(0, 3);
    const r = buildPractice(matched, f({ modes: ["form"] }), items, rng);
    expect(r.steps).toHaveLength(0);
    expect(r.skipped).toBe(3);
  });
});

describe("sanitizeFilters", () => {
  it("drops unknown values and falls back to defaults", () => {
    const s = sanitizeFilters({ categories: ["nope", "idiom"], topics: "money", levels: ["X1", "C2"], count: 7, modes: [], deck: "maybe", search: 3 });
    expect(s.categories).toEqual(["idiom"]);
    expect(s.topics).toEqual([]);
    expect(s.levels).toEqual(["C2"]);
    expect(s.count).toBe(10);
    expect(s.modes).toEqual(DEFAULT_FILTERS.modes);
    expect(s.deck).toBe("any");
    expect(s.search).toBe("");
  });

  it("returns the defaults for garbage", () => {
    expect(sanitizeFilters(null)).toEqual(DEFAULT_FILTERS);
    expect(sanitizeFilters("x")).toEqual(DEFAULT_FILTERS);
  });
});

describe("practice URLs", () => {
  it("parsePracticeParams ignores unknown values", () => {
    expect(parsePracticeParams(new URLSearchParams("category=nope,idiom&verb=get&level=X1"))).toEqual({ categories: ["idiom"], verb: "get" });
    expect(parsePracticeParams(new URLSearchParams("topic=money,law&area=ma&particle=up&level=C1,C2"))).toEqual({
      topics: ["money", "law"],
      area: "ma",
      particle: "up",
      levels: ["C1", "C2"],
    });
    expect(parsePracticeParams(new URLSearchParams("area=zz&verb=Get%20up"))).toEqual({});
  });

  it("an unknown verb or particle in the URL is dropped", () => {
    expect(parsePracticeParams(new URLSearchParams("category=nope&verb=zzz"))).toEqual({});
    expect(parsePracticeParams(new URLSearchParams("particle=zzz"))).toEqual({});
    expect(sanitizeFilters({ verb: "zzz", particle: "qq" })).toMatchObject({ verb: null, particle: null });
  });

  it("a link with filters replaces the remembered filters but keeps the session options", () => {
    const saved = { ...DEFAULT_FILTERS, categories: ["confusable"], levels: ["B2"], search: "law", deck: "in", count: 30, modes: ["gap"], includeOwn: true };
    const f2 = initialFilters(saved, new URLSearchParams("topic=health"));
    expect(f2.topics).toEqual(["health"]);
    expect(f2.categories).toEqual([]);
    expect(f2.levels).toEqual([]);
    expect(f2.search).toBe("");
    expect(f2.deck).toBe("any");
    expect(f2.count).toBe(30);
    expect(f2.modes).toEqual(["gap"]);
    expect(f2.includeOwn).toBe(true);
  });

  it("without filters in the URL the remembered filters come back as they were", () => {
    const saved = { ...DEFAULT_FILTERS, categories: ["idiom"], verb: "get", count: 20 };
    expect(initialFilters(saved, new URLSearchParams(""))).toEqual(sanitizeFilters(saved));
    expect(initialFilters(saved, new URLSearchParams("verb=Nope%20x"))).toEqual(sanitizeFilters(saved));
  });

  it("practiceHref round-trips through parsePracticeParams", () => {
    const f2 = { categories: ["phrasal-verb" as const], verb: "get", topics: ["money" as const] };
    const href = practiceHref(f2);
    expect(href.startsWith("/vocab/practice?")).toBe(true);
    expect(parsePracticeParams(new URLSearchParams(href.split("?")[1]))).toEqual(f2);
    expect(practiceHref({})).toBe("/vocab/practice");
  });
});

describe("practising a chosen set of words", () => {
  it("?ids= keeps only those words, own words included, whatever the other filters", async () => {
    const { parsePracticeParams, initialFilters, matchPractice } = await import("./practice");
    const p = new URLSearchParams("ids=a,mine:x");
    expect(parsePracticeParams(p).ids).toEqual(["a", "mine:x"]);
    const f = initialFilters({ categories: ["idiom"] }, p);
    const items = [
      { id: "a", term: "a", translation: "a", category: "collocation", source: "bank" },
      { id: "b", term: "b", translation: "b", category: "idiom", source: "bank" },
      { id: "mine:x", term: "x", translation: "x", category: "general-c1", source: "mine" },
    ] as never;
    expect(matchPractice(items, new Set(), f).map((i: { id: string }) => i.id)).toEqual(["a", "mine:x"]);
  });
});
