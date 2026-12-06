import { describe, expect, it } from "vitest";
import type { Story, StoryExpression } from "@/content/schema/story";
import type { CustomWord } from "./deck";
import { bankIdForTerm, firstIdByTerm, itemFromCustom, itemFromStory, resolveItems, storyItemId } from "./items";

const expr: StoryExpression = {
  text: "put off",
  type: "phrasal verb",
  definition: "To delay something.",
  translation: "aplazar",
  example: "They put off the meeting.",
};

const story = {
  id: "s-test",
  title: "Test",
  level: "C1",
  paragraphs: ["Nina had a call to make. She kept trying to put off the decision. Then she called."],
  expressions: [expr],
} as unknown as Story;

const word: CustomWord = { id: "mine-1", term: "gavel", translation: "mazo", updatedAt: 1, deletedAt: null };

describe("vocab items", () => {
  it("builds a story item as a phrasal verb that can reach recall", () => {
    const item = itemFromStory(story, expr);
    expect(item.id).toBe(storyItemId("s-test", "put off"));
    expect(item.category).toBe("phrasal-verb");
    expect(item.maxLevel).toBe("recall");
    expect(item.examples[0]).toBe("She kept trying to put off the decision.");
    expect(item.examples).toContain("They put off the meeting.");
  });

  it("finds a bank entry by term, ignoring case", () => {
    expect(bankIdForTerm("Put off")).toBe("v-pv-put-off");
    expect(bankIdForTerm("nonexistent phrase")).toBeUndefined();
  });

  it("a custom word without example can only be recognised", () => {
    const item = itemFromCustom(word);
    expect(item.maxLevel).toBe("recognise");
    expect(item.category).toBe("general-c1");
    expect(item.level).toBe("C1");
    expect(itemFromCustom({ ...word, example: "The judge banged the gavel." }).maxLevel).toBe("recall");
  });

  it("resolveItems skips unknown ids without throwing", () => {
    const map = resolveItems(["v-pv-put-off", "does-not-exist", "mine-1"], [word]);
    expect(map.has("v-pv-put-off")).toBe(true);
    expect(map.has("does-not-exist")).toBe(false);
    expect(map.get("mine-1")?.source).toBe("mine");
    expect(map.get("v-pv-put-off")?.maxLevel).toBe("use");
  });
});

describe("firstIdByTerm", () => {
  it("keeps the first entry when two share a term", () => {
    expect(firstIdByTerm([{ id: "v-a", term: "Exit" }, { id: "v-b", term: "exit" }]).get("exit")).toBe("v-a");
  });
});

describe("resolveItems with saved examples", () => {
  it("resolveItems appends saved examples and skips deleted ones", () => {
    const extras = [
      { uid: "x1", itemId: "v-pv-put-off", sentence: "We put off the launch.", at: 1, updatedAt: 1, deletedAt: null },
      { uid: "x2", itemId: "v-pv-put-off", sentence: "Deleted one.", at: 2, updatedAt: 3, deletedAt: 3 },
      { uid: "x3", itemId: "mine-1", sentence: "The judge banged the gavel.", at: 1, updatedAt: 1, deletedAt: null },
    ];
    const map = resolveItems(["v-pv-put-off", "mine-1"], [word], extras);
    const pv = map.get("v-pv-put-off")!.examples;
    expect(pv.at(-1)).toBe("We put off the launch.");
    expect(pv).not.toContain("Deleted one.");
    expect(map.get("mine-1")!.examples).toEqual(["The judge banged the gavel."]);
    expect(resolveItems(["v-pv-put-off"], []).get("v-pv-put-off")!.examples).not.toContain("We put off the launch.");
  });
});
