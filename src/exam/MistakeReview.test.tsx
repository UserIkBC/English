import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { readingItemSchema, type ReadingItem } from "@/content/schema/reading";
import { valid } from "@/test/readingFixtures";
import { _resetDbForTests, recordAttempt } from "@/progress/attempts";
import { MistakeReview, MistakesOverview } from "./MistakeReview";

const item = (id: string): ReadingItem => readingItemSchema.parse({ ...valid["r-short-mc"], id });

afterEach(async () => {
  await _resetDbForTests();
});

describe("mistakes", () => {
  it("the overview counts pending mistakes per task type and links to them", async () => {
    await recordAttempt({ itemId: "r-short-mc-0001", type: "r-short-mc", level: "C1", correct: 0, total: 1, at: 1 });
    await recordAttempt({ itemId: "r-short-mc-0002", type: "r-short-mc", level: "C1", correct: 1, total: 1, at: 2 });
    render(<MistakesOverview types={[{ id: "r-short-mc", name: "Short texts", skill: "Reading" }, { id: "r-mc-5", name: "Long text", skill: "Reading" }]} />);
    const row = await screen.findByRole("link", { name: /Short texts/ });
    expect(row).toHaveAttribute("href", "/exam/review/r-short-mc");
    expect(row).toHaveTextContent("1 exercise to get right");
    expect(screen.queryByRole("link", { name: /Long text/ })).toBeNull();
  });

  it("the overview says so when there is nothing to review", async () => {
    render(<MistakesOverview types={[{ id: "r-short-mc", name: "Short texts", skill: "Reading" }]} />);
    expect(await screen.findByText(/No mistakes to review/)).toBeInTheDocument();
  });

  it("the review only offers the exercises you got wrong", async () => {
    await recordAttempt({ itemId: "r-short-mc-0002", type: "r-short-mc", level: "C1", correct: 0, total: 1, at: 1 });
    render(<MistakeReview type="r-short-mc" items={[item("r-short-mc-0001"), item("r-short-mc-0002")]} />);
    expect(await screen.findByText(/1 exercise left/)).toBeInTheDocument();
  });
});
