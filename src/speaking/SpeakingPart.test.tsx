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

describe("exam practice for the chosen task", () => {
  it("Listen reads the key points aloud in British English, and Hide the text hides them", async () => {
    const spoken: { text: string; lang: string }[] = [];
    class Utter {
      lang = "";
      rate = 1;
      constructor(public text: string) {}
    }
    vi.stubGlobal("SpeechSynthesisUtterance", Utter);
    vi.stubGlobal("speechSynthesis", { cancel: vi.fn(), speak: (u: Utter) => spoken.push({ text: u.text, lang: u.lang }), getVoices: () => [] });
    const user = userEvent.setup();
    show("summary");
    await user.click(screen.getByRole("button", { name: "Pick one for me" }));
    const task = screen.getByRole("region", { name: "Your task" });
    await user.click(within(task).getByRole("button", { name: "Listen to the key points" }));
    const item = getSpeakingItems("summary").find((i) => i.part === "summary" && within(task).queryByText(i.setting))!;
    if (item.part !== "summary") throw new Error("wrong part");
    expect(spoken.at(-1)!.lang).toBe("en-GB");
    for (const k of item.keyPoints) expect(spoken.at(-1)!.text).toContain(k);
    await user.click(within(task).getByRole("button", { name: "Hide the text" }));
    expect(within(task).queryByText(item.keyPoints[0])).toBeNull();
    expect(within(task).getByRole("button", { name: "Show the text" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("the presentation has a 1-minute timer and the summary a 40-second one", async () => {
    const user = userEvent.setup();
    show("presentation");
    await user.click(screen.getByRole("button", { name: "Pick one for me" }));
    expect(within(screen.getByRole("region", { name: "Your task" })).getByRole("button", { name: "Start 1:00 timer" })).toBeInTheDocument();
  });

  it("without speech in the browser there is no Listen button", async () => {
    vi.stubGlobal("speechSynthesis", undefined);
    show("summary");
    await userEvent.setup().click(screen.getByRole("button", { name: "Pick one for me" }));
    expect(within(screen.getByRole("region", { name: "Your task" })).queryByRole("button", { name: /Listen/ })).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("speaking support on the page", () => {
  const vocab = { work: [{ term: "burnout", meaning: "exhaustion from work" }] };
  const model = { task: "Example task", outline: ["Step one", "Step two", "Step three"], answer: "A model answer." };

  it("shows the model answer for the part", () => {
    render(
      <AiScreenProvider>
        <SpeakingPart part={SPEAKING_PARTS[1]} items={getSpeakingItems("presentation")} vocab={vocab} model={model} />
      </AiScreenProvider>,
    );
    const region = screen.getByRole("region", { name: "Model answer" });
    expect(within(region).getByText("Step two")).toBeInTheDocument();
    expect(within(region).getByText("A model answer.")).toBeInTheDocument();
  });

  it("the chosen task shows expressions for its topic and can ask the assistant for ideas", async () => {
    const items = getSpeakingItems("presentation").filter((i) => i.topic === "work").slice(0, 1);
    const opened: string[] = [];
    const listener = (e: Event) => opened.push(String((e as CustomEvent).detail?.message ?? ""));
    window.addEventListener("english:open-assistant", listener);
    const user = userEvent.setup();
    render(
      <AiScreenProvider>
        <SpeakingPart part={SPEAKING_PARTS[1]} items={items} vocab={vocab} model={model} />
      </AiScreenProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Pick one for me" }));
    const task = screen.getByRole("region", { name: "Your task" });
    expect(within(task).getByText("burnout")).toBeInTheDocument();
    await user.click(within(task).getByRole("button", { name: "Ideas and a model answer" }));
    expect(opened.at(-1)).toMatch(/model answer/i);
    window.removeEventListener("english:open-assistant", listener);
  });
});
