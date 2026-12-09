import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import { getDeck, type CustomWord } from "@/vocab/deck";
import { confirmDeckAction, examPath, handleToolCall, planDeckAction, practicePath, resolveTerms } from "./clientTools";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

const mine: CustomWord = { id: "mine:1", term: "Gavel", translation: "mazo", updatedAt: 1, deletedAt: null };
const gone: CustomWord = { id: "mine:2", term: "quill", translation: "pluma", updatedAt: 1, deletedAt: 5 };
const deps = () => ({ navigate: vi.fn(), askConfirm: vi.fn() });

describe("resolveTerms", () => {
  it("resolveTerms finds bank and own words case-insensitively", () => {
    const r = resolveTerms(["  Put Off ", "gavel", "quill", "zzz unknown"], [mine, gone]);
    expect(r.found).toEqual([
      { term: "Put Off", itemId: "v-pv-put-off" },
      { term: "gavel", itemId: "mine:1" },
    ]);
    expect(r.missing).toEqual(["quill", "zzz unknown"]);
  });
});

describe("deck actions", () => {
  it("a missing word is created as my word with the AI translation only after Confirm", async () => {
    const plan = planDeckAction("add", [{ term: "put off", translation: "aplazar" }, { term: "brainstorm session", translation: "lluvia de ideas", example: "We held a brainstorm session." }], []);
    expect(plan.missing).toEqual([{ term: "brainstorm session", translation: "lluvia de ideas", example: "We held a brainstorm session." }]);
    const db = (await getDb())!;
    expect(await db.vocabCustom.count()).toBe(0);
    expect(await getDeck()).toEqual([]);
    expect(await confirmDeckAction(plan)).toBe("Added 2 words.");
    const [w] = await db.vocabCustom.toArray();
    expect(w).toMatchObject({ term: "brainstorm session", translation: "lluvia de ideas", example: "We held a brainstorm session.", deletedAt: null });
    expect(w.id).toMatch(/^mine:/);
    const deck = await getDeck();
    expect(deck.map((c) => c.itemId).sort()).toEqual(["v-pv-put-off", w.id].sort());
    expect(deck.find((c) => c.itemId === w.id)!.origin).toBe("mine");
  });

  it("removing says how many words were removed", async () => {
    await confirmDeckAction(planDeckAction("add", [{ term: "put off", translation: "aplazar" }], []));
    const plan = planDeckAction("remove", [{ term: "put off" }, { term: "nothing here" }], []);
    expect(plan.missing).toEqual([]);
    expect(await confirmDeckAction(plan)).toBe("Removed 1 word.");
    expect(await getDeck()).toEqual([]);
  });

  it("deck actions never run without confirmation and cap at 20 terms", async () => {
    const d = deps();
    const terms = Array.from({ length: 20 }, (_, i) => ({ term: `word number ${i}`, translation: `palabra ${i}` }));
    const r = await handleToolCall({ toolName: "addToDeck", input: { terms } }, d);
    expect(r).toEqual({ pending: true });
    expect(d.askConfirm).toHaveBeenCalledTimes(1);
    expect(d.askConfirm.mock.calls[0][0].missing).toHaveLength(20);
    expect(await getDeck()).toEqual([]);
    expect(await (await getDb())!.vocabCustom.count()).toBe(0);
    expect(planDeckAction("add", [...terms, ...terms], []).missing).toHaveLength(20);
    const over = await handleToolCall({ toolName: "addToDeck", input: { terms: [...terms, terms[0]] } }, d);
    expect(over).toEqual({ output: { error: "I couldn't do that" } });
    expect(d.askConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("navigation tools", () => {
  it("invalid tool input is refused without navigating", async () => {
    const d = deps();
    const refused = { output: { error: "I couldn't do that" } };
    expect(await handleToolCall({ toolName: "startPractice", input: { filters: { categories: ["nonsense"] } } }, d)).toEqual(refused);
    expect(await handleToolCall({ toolName: "openExamTask", input: { skill: "grammar" } }, d)).toEqual(refused);
    expect(await handleToolCall({ toolName: "openExamTask", input: { skill: "reading", type: "x" } }, d)).toEqual(refused);
    expect(await handleToolCall({ toolName: "deleteEverything", input: {} }, d)).toEqual(refused);
    expect(d.navigate).not.toHaveBeenCalled();
  });

  it("startPractice navigates to practiceHref of the sanitised filters", async () => {
    const d = deps();
    const r = await handleToolCall({ toolName: "startPractice", input: { filters: { categories: ["phrasal-verb"], verb: "put", particle: "zzz" } } }, d);
    expect(d.navigate).toHaveBeenCalledWith("/vocab/practice?category=phrasal-verb&verb=put");
    expect(r).toEqual({ output: { opened: "/vocab/practice?category=phrasal-verb&verb=put" } });
    expect(practicePath({ verb: "notaverb" })).toBeNull();
    expect(practicePath({})).toBe("/vocab/practice");
  });

  it("examPath opens valid task types and the menus", () => {
    expect(examPath({ skill: "reading", type: "r-gap-mc-1" })).toBe("/exam/reading/r-gap-mc-1");
    expect(examPath({ skill: "listening", type: "l-mc-1" })).toBe("/exam/listening/l-mc-1");
    expect(examPath({ skill: "writing", type: "2" })).toBe("/exam/writing/2");
    expect(examPath({ skill: "writing" })).toBe("/exam/writing");
    expect(examPath({ skill: "reading" })).toBe("/exam");
    expect(examPath({ skill: "writing", type: "3" })).toBeNull();
    expect(examPath({ skill: "speaking" })).toBe("/exam/speaking");
    expect(examPath({ skill: "speaking", type: "argument" })).toBe("/exam/speaking/argument");
    expect(examPath({ skill: "speaking", type: "interview" })).toBeNull();
    expect(examPath({ skill: "listening", type: "r-gap-mc-1" })).toBeNull();
  });
});
