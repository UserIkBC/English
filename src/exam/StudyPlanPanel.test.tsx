import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { recordAttempt } from "@/progress/attempts";
import { getPref, setPref } from "@/vocab/prefs";
import { EXAM_DATE_KEY } from "./studyPlan";
import { StudyPlanPanel, todayIso } from "./StudyPlanPanel";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const inDays = (n: number) => todayIso(Date.now() + n * 86_400_000);

describe("StudyPlanPanel", () => {
  it("shows the days left and today's tasks, mistakes included", async () => {
    await setPref(EXAM_DATE_KEY, inDays(40));
    await recordAttempt({ itemId: "r-mc-5-0001", type: "r-mc-5", level: "C1", correct: 2, total: 5, at: Date.now() });
    render(<StudyPlanPanel />);
    const plan = await screen.findByRole("region", { name: "Today's plan" });
    expect(within(plan).getByText("40 days to your exam")).toBeInTheDocument();
    expect(within(plan).getByRole("link", { name: "Fix your mistakes (1)" })).toHaveAttribute("href", "/exam/review");
  });

  it("saves the exam date you pick, and ticking a task counts it as done", async () => {
    const user = userEvent.setup();
    render(<StudyPlanPanel />);
    const plan = await screen.findByRole("region", { name: "Today's plan" });
    expect(within(plan).getByText("No exam date yet")).toBeInTheDocument();
    const date = inDays(20);
    const input = within(plan).getByLabelText("Exam date");
    await user.clear(input);
    await user.type(input, date);
    await expect.poll(() => getPref(EXAM_DATE_KEY)).toBe(date);
    const first = within(plan).getAllByRole("checkbox")[0];
    await user.click(first);
    expect(within(plan).getByText(/^1 of \d+ done/)).toBeInTheDocument();
  });
});
