import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { VocabItem } from "./items";
import { explainMessage } from "@/ai/explain";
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

describe("Why is this wrong?", () => {
  const status = (signedIn: boolean) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ signedIn, configured: true, used: 0, limit: 50 }), { headers: { "Content-Type": "application/json" } })),
    );
  const step = { item, question: { mode: "particle" as const, masked: "Please get on _____ it.", options: ["up", "with", "off", "in"], answer: 1 } };

  it("Why is this wrong? appears only after a wrong answer and opens the assistant with explainMessage", async () => {
    status(true);
    const user = userEvent.setup();
    const seen: string[] = [];
    const h = (e: Event) => seen.push((e as CustomEvent<{ message: string }>).detail.message);
    window.addEventListener("english:open-assistant", h);
    const first = render(<QuestionView step={step} onAnswer={() => {}} answered={false} />);
    await user.click(screen.getByRole("radio", { name: /with/ }));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("button", { name: "Why is this wrong?" })).toBeNull();
    first.unmount();

    render(<QuestionView step={step} onAnswer={() => {}} answered={false} />);
    await user.click(screen.getByRole("radio", { name: /up/ }));
    await user.click(await screen.findByRole("button", { name: "Why is this wrong?" }));
    window.removeEventListener("english:open-assistant", h);
    expect(seen).toEqual([explainMessage(step, "up")]);
    vi.unstubAllGlobals();
  });

  it("is hidden when AI cannot be used", async () => {
    status(false);
    const user = userEvent.setup();
    render(<QuestionView step={step} onAnswer={() => {}} answered={false} />);
    await user.click(screen.getByRole("radio", { name: /up/ }));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("button", { name: "Why is this wrong?" })).toBeNull();
    vi.unstubAllGlobals();
  });
});
