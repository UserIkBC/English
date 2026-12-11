import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { getPref, setPref } from "@/vocab/prefs";
import type { GrammarLesson } from "@/content/schema/grammar";
import { GRAMMAR_SCORES_KEY, GrammarIndex, GrammarPractice } from "./GrammarPractice";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const lesson: GrammarLesson = {
  id: "g-test",
  title: "Test lesson",
  level: "C1",
  summary: "Resumen.",
  sections: [{ heading: "Form", text: "x", examples: ["x"] }],
  pitfalls: ["x"],
  exercises: [
    { kind: "gap", prompt: "Never ___ I seen it.", answers: ["have"], explanation: "Inversión con have." },
    { kind: "choice", prompt: "Pick the right one.", options: ["Wrong one", "Right one"], answer: 1, explanation: "Porque sí." },
    { kind: "rewrite", prompt: "I had never seen it.", start: "Never", answers: ["had I seen it"], explanation: "Had I seen." },
  ],
};

describe("grammar practice", () => {
  it("checks each exercise, explains it, and saves your best score to the account", async () => {
    const user = userEvent.setup();
    render(<GrammarPractice lesson={lesson} />);
    const box = screen.getByRole("region", { name: "Practice" });
    expect(box).toHaveTextContent("Never ___ I seen it.");
    await user.type(within(box).getByLabelText("Your answer"), "have");
    await user.click(within(box).getByRole("button", { name: "Check" }));
    expect(within(box).getByRole("status")).toHaveTextContent(/Right.*Inversión con have/);
    await user.click(within(box).getByRole("button", { name: "Next" }));

    await user.click(within(box).getByRole("radio", { name: "Wrong one" }));
    await user.click(within(box).getByRole("button", { name: "Check" }));
    expect(within(box).getByRole("status")).toHaveTextContent(/Not quite.*Right one/);
    await user.click(within(box).getByRole("button", { name: "Next" }));

    expect(box).toHaveTextContent("I had never seen it.");
    await user.type(within(box).getByLabelText("Your answer"), "had I seen it.");
    await user.click(within(box).getByRole("button", { name: "Check" }));
    await user.click(within(box).getByRole("button", { name: "Finish" }));
    expect(within(box).getByText("2 of 3 right")).toBeInTheDocument();
    await expect.poll(async () => (await getPref<Record<string, number>>(GRAMMAR_SCORES_KEY))?.["g-test"]).toBe(67);
  });

  it("the lesson list shows your best score", async () => {
    await setPref(GRAMMAR_SCORES_KEY, { "g-test": 80 });
    render(<GrammarIndex lessons={[{ id: "g-test", title: "Test lesson", level: "C1", count: 3 }]} />);
    expect(await screen.findByText("Best: 80%")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Test lesson/ })).toHaveAttribute("href", "/grammar/g-test");
  });
});
