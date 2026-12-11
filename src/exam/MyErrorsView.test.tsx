import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { saveWriting, setWritingResult } from "@/writing/attempts";
import { getPref } from "@/vocab/prefs";
import { ERROR_STREAKS_KEY, errorKey } from "./myErrors";
import { MyErrorsView } from "./MyErrorsView";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const crit = { score: 3, comment: "a" };
async function seed() {
  for (const [text, at] of [["It depends of the weather.", 1], ["Everything depends of money. I am agree.", 2]] as const) {
    const uid = await saveWriting({ part: 2, promptId: "w2-a", text, words: 5, durationMs: 1, result: null, at });
    await setWritingResult(uid, {
      overall: { scale: 170, cefr: "B2" },
      criteria: { content: crit, communicativeAchievement: crit, organisation: crit, language: crit },
      errors: [
        { quote: "depends of", correction: "depends on", explanation: "Depend va con on.", kind: "grammar" },
        ...(at === 2 ? [{ quote: "I am agree", correction: "I agree", explanation: "Agree es un verbo.", kind: "grammar" as const }] : []),
      ],
      strengths: ["a"],
      nextLevel: ["a", "b"],
    });
  }
}

describe("MyErrorsView", () => {
  it("says what to do when nothing has been marked yet", async () => {
    render(<MyErrorsView />);
    expect(await screen.findByText(/No marked writings or speaking answers yet/)).toBeInTheDocument();
  });

  it("shows how often you repeat each mistake and lets you practise with your own sentences", async () => {
    await seed();
    const user = userEvent.setup();
    render(<MyErrorsView />);
    const repeated = await screen.findByRole("region", { name: "Mistakes you repeat" });
    expect(repeated).toHaveTextContent(/depends of.*depends on.*2 times/);

    await user.click(screen.getByRole("button", { name: "Practise your mistakes (2)" }));
    const ex = screen.getByRole("region", { name: "Fix your mistake" });
    expect(ex).toHaveTextContent("Everything depends of money.");
    await user.type(within(ex).getByLabelText("Correct version of the highlighted words"), "depends on");
    await user.click(within(ex).getByRole("button", { name: "Check" }));
    expect(within(ex).getByRole("status")).toHaveTextContent(/Right/);
    await expect.poll(async () => (await getPref<Record<string, number>>(ERROR_STREAKS_KEY))?.[errorKey("depends of", "depends on")]).toBe(1);

    await user.click(within(ex).getByRole("button", { name: "Next" }));
    await user.type(within(ex).getByLabelText("Correct version of the highlighted words"), "I am agreeing");
    await user.click(within(ex).getByRole("button", { name: "Check" }));
    expect(within(ex).getByRole("status")).toHaveTextContent(/Not quite.*I agree/);
    await user.click(within(ex).getByRole("button", { name: "Finish" }));
    expect(screen.getByText("1 of 2 right")).toBeInTheDocument();
  });
});
