import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { VocabItem } from "./items";
import { MODE_TITLE, QuestionView } from "./QuestionView";

const item: VocabItem = {
  id: "v-pv-get-on-with",
  term: "get on with",
  category: "phrasal-verb",
  level: "B2",
  translation: "seguir con",
  examples: ["Please get on with it."],
  source: "bank",
  maxLevel: "use",
};

describe("QuestionView", () => {
  it("a particle question is answered by choosing an option", async () => {
    const onAnswer = vi.fn();
    render(
      <QuestionView step={{ item, question: { mode: "particle", masked: "Please get on _____ it.", options: ["up", "with", "off", "in"], answer: 1 } }} onAnswer={onAnswer} answered={false} />,
    );
    expect(screen.getByTestId("prompt")).toHaveTextContent("Please get on _____ it.");
    await userEvent.setup().click(screen.getByRole("radio", { name: /with/ }));
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it("a form question is answered by typing", async () => {
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(<QuestionView step={{ item, question: { mode: "form", masked: "She is _____ (DECIDE).", accepted: ["indecisive"] } }} onAnswer={onAnswer} answered={false} />);
    await user.type(screen.getByLabelText("Your answer"), "indecisive");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(onAnswer).toHaveBeenCalledWith(true);
  });

  it("has a title for the new modes", () => {
    expect(MODE_TITLE.particle).toBe("Choose the missing particle");
    expect(MODE_TITLE.form).toBe("Complete with the right form of the word in capitals");
  });
});
