import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import { getDeck } from "./deck";
import { DEFAULT_FILTERS, type PracticeFilters } from "./practice";
import { PracticeSession } from "./PracticeSession";
import { getPref, PRACTICE_FILTERS_KEY } from "./prefs";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

let seed = 3;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const flips: PracticeFilters = { ...DEFAULT_FILTERS, categories: ["phrasal-verb"], modes: ["flip-en"], count: 10 };

async function clickStart(user: ReturnType<typeof userEvent.setup>) {
  const start = screen.getByRole("button", { name: "Start" });
  await waitFor(() => expect(start).toBeEnabled(), { timeout: 3000 });
  await user.click(start);
}

async function answerAll(user: ReturnType<typeof userEvent.setup>, firstGotIt: boolean) {
  for (let i = 0; i < 10; i++) {
    await user.click(await screen.findByRole("button", { name: "Show answer" }, { timeout: 3000 }));
    await user.click(screen.getByRole("button", { name: i === 0 && firstGotIt ? "Got it" : "Missed it" }));
    await user.click(screen.getByRole("button", { name: i === 9 ? "See results" : "Next" }));
  }
}

describe("PracticeSession", () => {
  it("zero matches disables Start and names the last filter", async () => {
    const user = userEvent.setup();
    render(<PracticeSession initial={DEFAULT_FILTERS} rng={rng} />);
    await user.type(screen.getByLabelText("Search"), "zzzqqqxx");
    expect(await screen.findByText("No entries match. Try clearing Search.")).toBeInTheDocument();
    expect(screen.getByTestId("match-count")).toHaveTextContent("0 entries match");
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("a session never writes reviews or cards", async () => {
    const user = userEvent.setup();
    render(<PracticeSession initial={flips} rng={rng} />);
    await clickStart(user);
    await answerAll(user, true);
    expect(await screen.findByText("1 correct of 10")).toBeInTheDocument();
    const db = (await getDb())!;
    expect(await db.vocabReviews.count()).toBe(0);
    expect(await db.vocabCards.count()).toBe(0);
  });

  it("Add all missed to my deck adds only the missed items", async () => {
    const user = userEvent.setup();
    render(<PracticeSession initial={flips} rng={rng} />);
    await clickStart(user);
    await answerAll(user, true);
    await user.click(await screen.findByRole("button", { name: "Add all missed to my deck" }));
    await waitFor(async () => expect(await getDeck()).toHaveLength(9), { timeout: 3000 });
  });

  it("Start saves the filters as a preference", async () => {
    const user = userEvent.setup();
    render(<PracticeSession initial={flips} rng={rng} />);
    await clickStart(user);
    await waitFor(async () => expect((await getPref<PracticeFilters>(PRACTICE_FILTERS_KEY))?.categories).toEqual(["phrasal-verb"]), { timeout: 3000 });
  });
});
