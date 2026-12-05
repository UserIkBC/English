import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ListeningRenderer } from "./ListeningRenderer";
import type { ListeningItem } from "@/content/schema/listening";

const OPTIONS = ["opt-a", "opt-b", "opt-c", "opt-d", "opt-e", "opt-f", "opt-g", "opt-h"];
const clip = (t: string) => ({ segments: [{ speaker: "S", voice: "bf_emma" as const, text: t }] });

const MATCH1: ListeningItem = {
  id: "l-match-1-test",
  type: "l-match-1",
  level: "B2",
  source: "bank",
  context: "ctx",
  question: "q",
  clips: [clip("1"), clip("2"), clip("3"), clip("4"), clip("5")],
  options: OPTIONS,
  answers: [0, 1, 2, 3, 4],
  explanations: ["e1", "e2", "e3", "e4", "e5"],
};

describe("ListeningRenderer, emparejar", () => {
  it("baraja las opciones para que las respuestas no sigan el orden A, B, C…", () => {
    render(<ListeningRenderer item={MATCH1} response={[]} onChange={() => {}} result={null} />);
    const shown = within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.textContent?.slice(1));
    expect([...shown].sort()).toEqual(OPTIONS);
    expect(shown).not.toEqual(OPTIONS);
  });

  it("la letra pulsada guarda el índice original de la opción", async () => {
    const onChange = vi.fn();
    render(<ListeningRenderer item={MATCH1} response={[]} onChange={onChange} result={null} />);
    const group = screen.getByRole("radiogroup", { name: "Hablante 1" });
    await userEvent.click(within(group).getByRole("radio", { name: /opt-c$/ }));
    expect(onChange).toHaveBeenCalledWith([2]);
  });
});
