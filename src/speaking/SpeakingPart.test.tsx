import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AiScreenProvider } from "@/ai/AiScreenContext";
import { getSpeakingItems } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { SpeakingPart } from "./SpeakingPart";

vi.mock("next/navigation", () => ({ usePathname: () => "/exam/speaking/summary" }));

const show = (id: "presentation" | "summary" | "recommendation") =>
  render(
    <AiScreenProvider>
      <SpeakingPart part={SPEAKING_PARTS.find((p) => p.id === id)!} items={getSpeakingItems(id)} />
    </AiScreenProvider>,
  );

describe("SpeakingPart", () => {
  it("shows the tips, the useful phrases and every task of the part", () => {
    show("presentation");
    const part = SPEAKING_PARTS.find((p) => p.id === "presentation")!;
    expect(screen.getByText(part.tips[0])).toBeInTheDocument();
    expect(screen.getByText(part.phrases[0])).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "All tasks" });
    expect(list.children).toHaveLength(getSpeakingItems("presentation").length);
  });

  it("Pick one for me shows a single task to practise", async () => {
    show("presentation");
    expect(screen.queryByRole("region", { name: "Your task" })).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Pick one for me" }));
    const task = screen.getByRole("region", { name: "Your task" });
    const titles = getSpeakingItems("presentation").map((i) => (i.part === "presentation" ? i.title : ""));
    expect(titles.some((t) => within(task).queryByText(t))).toBe(true);
  });

  it("a summary task shows its four key points and the three follow-up questions", () => {
    show("summary");
    const first = getSpeakingItems("summary")[0];
    if (first.part !== "summary") throw new Error("wrong part");
    for (const k of first.keyPoints) expect(screen.getByText(k)).toBeInTheDocument();
    for (const q of first.questions) expect(screen.getByText(q)).toBeInTheDocument();
  });

  it("a recommendation task shows the message and the options", () => {
    show("recommendation");
    const first = getSpeakingItems("recommendation")[0];
    if (first.part !== "recommendation") throw new Error("wrong part");
    expect(screen.getByText(first.message)).toBeInTheDocument();
    for (const o of first.options) expect(screen.getByText(o.name)).toBeInTheDocument();
  });
});
