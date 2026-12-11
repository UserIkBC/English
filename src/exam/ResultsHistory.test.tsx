import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { getAttempts, recordAttempt } from "@/progress/attempts";
import { recordMock } from "@/progress/mocks";
import { getSpeakings, saveSpeaking } from "@/speaking/attempts";
import { saveWriting } from "@/writing/attempts";
import { getRemoved } from "@/progress/removed";
import { ResultsHistory, resultRows } from "./ResultsHistory";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const speakingResult = (scale: number) => ({
  transcript: "x",
  answeredTask: true,
  overall: { scale, cefr: "B1" },
  criteria: { pronunciationFluency: { score: 1, comment: "a" }, languageResource: { score: 1, comment: "a" }, discourseManagement: { score: 1, comment: "a" } },
  errors: [],
  strengths: ["a"],
  improved: "x",
  tips: ["a"],
});

describe("results history", () => {
  it("lists every kind of result, newest first, with what it was and its score", async () => {
    await recordAttempt({ itemId: "r-mc-5-0001", type: "r-mc-5", level: "C1", correct: 3, total: 5, at: 1 });
    await recordMock({ kind: "listening", score: 171, cefr: "B2", correct: 1, total: 2, durationMs: 1, at: 2 });
    await saveWriting({ part: 2, promptId: "w2-a", text: "x", words: 1, durationMs: 1, result: null, at: 3 });
    await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 5, result: speakingResult(140), at: 4 });
    const { getMocks } = await import("@/progress/mocks");
    const { getWritings } = await import("@/writing/attempts");
    const rows = resultRows(await getAttempts(), await getMocks(), await getWritings(), await getSpeakings());
    expect(rows.map((r) => [r.skill, r.title, r.score])).toEqual([
      ["Speaking", "Part 1 · Presentation", "140 · B1"],
      ["Writing", "Part 2 · Essay", "not marked"],
      ["Listening", "Mock exam", "171 · B2"],
      ["Reading", "Practice · Long text, 5 questions", "3/5"],
    ]);
  });

  it("deletes the selected results after confirming, and they leave the list and the progress", async () => {
    await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 5, result: speakingResult(120), at: 1 });
    await saveSpeaking({ part: "argument", itemId: "s4-a", seconds: 5, result: speakingResult(125), at: 2 });
    await saveSpeaking({ part: "summary", itemId: "s2-a", seconds: 5, result: speakingResult(190), at: 3 });
    const user = userEvent.setup();
    render(<ResultsHistory />);
    const list = await screen.findByRole("region", { name: "Your results" });
    await user.click(await within(list).findByRole("checkbox", { name: /Part 1 · Presentation/ }));
    await user.click(within(list).getByRole("checkbox", { name: /Part 4/ }));
    await user.click(within(list).getByRole("button", { name: "Delete selected (2)" }));
    const dialog = within(list).getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/estimated score/);
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await expect.poll(async () => (await getSpeakings()).map((s) => s.itemId)).toEqual(["s2-a"]);
    await expect.poll(async () => (await getRemoved()).length).toBe(2);
    await waitFor(() => expect(within(list).queryByRole("checkbox", { name: /Part 1 · Presentation/ })).toBeNull());
  });

  it("filters by skill", async () => {
    await recordAttempt({ itemId: "r-mc-5-0001", type: "r-mc-5", level: "C1", correct: 3, total: 5, at: 1 });
    await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 5, result: speakingResult(120), at: 2 });
    const user = userEvent.setup();
    render(<ResultsHistory />);
    const list = await screen.findByRole("region", { name: "Your results" });
    await within(list).findAllByRole("checkbox");
    await user.click(within(list).getByRole("button", { name: "Speaking" }));
    expect(within(list).getAllByRole("checkbox")).toHaveLength(1);
  });
});
