import { describe, expect, it } from "vitest";
import type { Attempt } from "@/progress/attempts";
import type { MockResult } from "@/progress/mocks";
import type { WritingAttempt } from "@/writing/attempts";
import { examProgress, MIN_ANSWERED } from "./progress";

const att = (type: string, correct: number, total: number, at = 1): Attempt => ({ itemId: `${type}-${at}`, type: type as Attempt["type"], level: "B2", correct, total, at });
const mock = (kind: "reading" | "listening", score: number, at: number): MockResult => ({ uid: `${kind}${at}`, kind, score, cefr: "C1", correct: 1, total: 1, durationMs: 1, at });
const writing = (part: 1 | 2, scale: number | null, at: number): WritingAttempt => ({
  uid: `w${at}`,
  part,
  promptId: "w",
  text: "",
  words: 0,
  durationMs: 0,
  at,
  updatedAt: at,
  result: scale === null ? null : ({ overall: { scale, cefr: "C1" } } as WritingAttempt["result"]),
});

describe("examProgress", () => {
  it("gives accuracy for every Reading and Listening task type, with a link to practise it", () => {
    const p = examProgress([att("r-short-mc", 2, 4), att("r-short-mc", 3, 4, 2)], [], []);
    expect(p.types).toHaveLength(15);
    const t = p.types.find((x) => x.id === "r-short-mc")!;
    expect(t).toMatchObject({ skill: "reading", answered: 8, accuracy: 63, href: "/exam/reading/r-short-mc" });
    expect(p.types.find((x) => x.id === "l-mc-1")).toMatchObject({ skill: "listening", answered: 0, accuracy: null, href: "/exam/listening/l-mc-1" });
  });

  it("weakest: the 3 lowest types under 80% with enough answers, worst first", () => {
    const n = MIN_ANSWERED;
    const p = examProgress(
      [att("r-short-mc", n - 1, n), att("r-mc-5", 1, n), att("l-mc-5", 2, n), att("l-sentence", 3, n), att("r-mc-2", 0, n - 1)],
      [],
      [],
    );
    expect(p.weakest.map((t) => t.id)).toEqual(["r-mc-5", "l-mc-5", "l-sentence"]);
    expect(p.untried.map((t) => t.id)).not.toContain("r-mc-5");
    expect(p.untried.map((t) => t.id)).toContain("l-mc-1");
  });

  it("score history per skill in time order, with the latest and the change from the previous one", () => {
    const p = examProgress([], [mock("reading", 170, 2), mock("reading", 165, 1), mock("listening", 182, 3)], []);
    expect(p.history.reading.map((s) => s.score)).toEqual([165, 170]);
    expect(p.latest.reading).toEqual({ score: 170, change: 5 });
    expect(p.latest.listening).toEqual({ score: 182, change: null });
  });

  it("writing weighs the latest graded email 25% and essay 75%; ungraded writings are ignored", () => {
    const p = examProgress([], [], [writing(1, 160, 1), writing(2, 180, 2), writing(2, null, 3)]);
    expect(p.latest.writing).toEqual({ score: 175, change: null });
    expect(p.history.writing.map((s) => s.score)).toEqual([160, 180]);
  });

  it("overall is the average of the skills that have a score, with its CEFR band", () => {
    const p = examProgress([], [mock("reading", 170, 1), mock("listening", 190, 2)], [writing(2, 180, 3)]);
    expect(p.overall).toEqual({ score: 180, cefr: "C1", skills: 3 });
    expect(examProgress([], [], []).overall).toBeNull();
  });
});

describe("speaking in the progress", () => {
  const sp = (part: "warmup" | "presentation" | "argument", scale: number, at: number) =>
    ({ uid: `s${at}`, part, itemId: "s", seconds: 30, at, updatedAt: at, result: { overall: { scale, cefr: "C1" } } }) as never;

  it("estimates Speaking from the latest answer of each marked part (not the warm-up) and counts it in the overall score", () => {
    const p = examProgress([], [mock("reading", 180, 1)], [], [sp("presentation", 170, 1), sp("presentation", 180, 2), sp("argument", 190, 3), sp("warmup", 100, 4)]);
    expect(p.latest.speaking).toEqual({ score: 185, change: null });
    expect(p.history.speaking.map((h) => h.score)).toEqual([170, 180, 190]);
    expect(p.overall).toMatchObject({ score: 183, skills: 2 });
  });
});
