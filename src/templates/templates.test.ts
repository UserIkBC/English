import { describe, expect, it } from "vitest";
import { getTemplate, getTemplates, templatesFor } from "@/content/templates";
import { splitSlots, TEMPLATE_SECTIONS, templateSchema } from "@/content/schema/templates";
import { recallLines, scoreRecall } from "./recall";
import { taskText } from "./taskText";

describe("template content", () => {
  it("every exam task has exactly one master template, plus variants; general Speaking has only phrases; ids are unique", () => {
    const all = getTemplates();
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const s of TEMPLATE_SECTIONS.filter((x) => x !== "speaking")) expect(all.filter((t) => t.section === s && t.set === "master").length, s).toBe(1);
    expect(all.filter((t) => t.section === "speaking").every((t) => t.set === "phrases")).toBe(true);
    expect(all.filter((t) => t.set === "variant").length).toBeGreaterThanOrEqual(15);
    expect(getTemplate("t-email-any")?.blocks[0].lines.length).toBeGreaterThanOrEqual(3);
  });

  it("templatesFor gives a practice page its own templates plus the general ones: master, variants, then phrases", () => {
    const writing1 = templatesFor(["email"]);
    expect(writing1.every((t) => t.section === "email")).toBe(true);
    expect(writing1.map((t) => t.set)).toEqual(["master", ...writing1.slice(1, -1).map(() => "variant"), "phrases"]);
    const speaking = templatesFor(["argument", "speaking"]);
    expect(new Set(speaking.map((t) => t.section))).toEqual(new Set(["argument", "speaking"]));
  });

  it("splitSlots separates fixed text from [slots]", () => {
    expect(splitSlots("Hi [Name], thanks for [topic].")).toEqual([
      { text: "Hi ", slot: false },
      { text: "[Name]", slot: true },
      { text: ", thanks for ", slot: false },
      { text: "[topic]", slot: true },
      { text: ".", slot: false },
    ]);
  });
});

describe("scoreRecall", () => {
  const line = "To start with, I'd suggest [idea], not least because [reason].";

  it("a perfect answer scores 100, whatever you put in the slots", () => {
    const r = scoreRecall(line, "To start with, I'd suggest a picnic, not least because it's cheap.");
    expect(r.score).toBe(100);
    expect(r.words.every((w) => w.hit)).toBe(true);
  });

  it("ignores case, punctuation and curly apostrophes", () => {
    expect(scoreRecall(line, "to start with i’d suggest X not least because Y").score).toBe(100);
  });

  it("marks the fixed words you missed", () => {
    const r = scoreRecall(line, "First, I'd suggest a picnic, mainly because it's cheap.");
    expect(r.score).toBeLessThan(60);
    expect(r.words.filter((w) => !w.hit).map((w) => w.word)).toEqual(["To", "start", "with,", "not", "least"]);
  });

  it("an empty answer scores 0 and a line with no fixed words scores 100", () => {
    expect(scoreRecall(line, "").score).toBe(0);
    expect(scoreRecall("[Your name]", "").score).toBe(100);
  });

  it("recallLines leaves out lines that are only a slot", () => {
    const t = getTemplate("t-email-master")!;
    const lines = recallLines(t);
    expect(lines.some((l) => l.text === "[Your name]")).toBe(false);
    expect(lines[0]).toEqual({ label: "Greeting", text: "Hi [Name]," });
  });
});

describe("taskText", () => {
  it("writes out an email task, an essay task and a speaking task", () => {
    const email = taskText({
      id: "w1-x",
      part: 1,
      topic: "work",
      situation: "Your manager is planning a party.",
      inputEmail: { from: "Laura", subject: "Party", body: "Any ideas?" },
      points: ["suggest a place", "suggest food", "say what to avoid"],
      instruction: "Write an email to Laura. Write at least 50 words.",
    });
    expect(email).toContain("Any ideas?");
    expect(email).toContain("- suggest food");
    const essay = taskText({ id: "w2-x", part: 2, topic: "work", statement: "Offices are obsolete.", views: ["a", "b", "c"] });
    expect(essay).toContain("Offices are obsolete.");
    expect(taskText({ id: "s4-x", part: "argument", topic: "t", statement: "Cities are too big." })).toContain("Cities are too big.");
  });
});

describe("gap fillers and filled-in examples", () => {
  const base = {
    id: "t-x",
    section: "email" as const,
    set: "variant" as const,
    title: "X",
    when: "Y",
    blocks: [
      { label: "A", lines: ["I'd suggest [idea]."], fills: { "[idea]": ["a picnic", "a quiz"] } },
      { label: "B", lines: ["Bye."] },
    ],
  };

  it("accepts fillers for a gap in the block, and rejects fillers for a gap that isn't there", () => {
    expect(templateSchema.safeParse(base).success).toBe(true);
    const wrong = { ...base, blocks: [{ ...base.blocks[0], fills: { "[reason]": ["a", "b"] } }, base.blocks[1]] };
    expect(templateSchema.safeParse(wrong).success).toBe(false);
  });

  it("a master template needs a filled-in example", () => {
    expect(templateSchema.safeParse({ ...base, set: "master" }).success).toBe(false);
    expect(templateSchema.safeParse({ ...base, set: "master", example: "Hi Laura,\n\nI'd suggest a picnic." }).success).toBe(true);
  });

  it("every master and every variant has a filled-in example and C2 fillers for every gap except names", () => {
    for (const t of getTemplates().filter((x) => x.set !== "phrases")) {
      expect(t.example, t.id).toBeTruthy();
      for (const b of t.blocks)
        for (const slot of b.lines.flatMap((l) => splitSlots(l).filter((p) => p.slot).map((p) => p.text)))
          if (!/name\]$/i.test(slot)) expect(b.fills?.[slot]?.length ?? 0, `${t.id} ${b.label} ${slot}`).toBeGreaterThanOrEqual(2);
    }
  });
});
