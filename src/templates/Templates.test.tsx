import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getPref } from "@/vocab/prefs";
import { getTemplate, templatesFor } from "@/content/templates";
import { TEMPLATE_PRACTISED_KEY, TEMPLATE_SCORES_KEY } from "./recall";
import { ModelAnswer } from "./ModelAnswer";
import { TemplateDrill } from "./TemplateDrill";
import { TemplateDrawer } from "./TemplateDrawer";
import { TemplateRecall } from "./TemplateRecall";
import { FilledExample, TemplateText, TemplateView } from "./TemplateView";

const template = getTemplate("t-presentation-master")!;

beforeEach(() => Object.defineProperty(navigator, "onLine", { value: true, configurable: true }));
afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("TemplateView", () => {
  it("shows every block with its slots marked", () => {
    render(<TemplateView template={template} />);
    expect(screen.getByRole("heading", { name: "Point 2" })).toBeInTheDocument();
    const slot = screen.getAllByText("[topic]")[0];
    expect(slot.tagName).toBe("MARK");
  });
});

describe("TemplateRecall", () => {
  it("hides each line, scores what you type, and saves your best score to the account", async () => {
    const user = userEvent.setup();
    render(<TemplateRecall template={template} />);
    const box = screen.getByRole("region", { name: "Memorise" });
    await user.click(within(box).getByRole("button", { name: "Start" }));
    expect(box).toHaveTextContent("Introduction");
    expect(box).not.toHaveTextContent("surprisingly strong feelings");
    await user.type(within(box).getByLabelText("Type the sentence"), "I'd like to talk about travel – something I have surprisingly strong feelings about, as it happens.");
    await user.click(within(box).getByRole("button", { name: "Check" }));
    expect(within(box).getByRole("status")).toHaveTextContent("100%");
    // The rest left empty: 1 of 5 lines right.
    for (let i = 0; i < 4; i++) {
      await user.click(within(box).getByRole("button", { name: "Next" }));
      await user.click(within(box).getByRole("button", { name: "Check" }));
    }
    await user.click(within(box).getByRole("button", { name: "Finish" }));
    expect(await within(box).findByText(/Your score: 20%/)).toBeInTheDocument();
    await waitFor(async () => expect(await getPref<Record<string, number>>(TEMPLATE_SCORES_KEY)).toEqual({ "t-presentation-master": 20 }));
    await waitFor(async () => expect((await getPref<Record<string, number>>(TEMPLATE_PRACTISED_KEY))?.["t-presentation-master"]).toBeGreaterThan(0));
  });
});

describe("ModelAnswer", () => {
  it("picks a task, asks the AI for an answer with the template and shows it", async () => {
    const calls: { url: string; body?: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
        const body = url.includes("/api/ai/status") ? { signedIn: true, configured: true, used: 0, limit: 500 } : { answer: "I'd like to talk about travel." };
        return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
      }),
    );
    const user = userEvent.setup();
    render(<ModelAnswer templateId={template.id} tasks={[{ id: "s1-a", text: "Travel\n- where\n- why\n- when" }]} />);
    expect(screen.getByText(/Travel/)).toBeInTheDocument();
    const write = await screen.findByRole("button", { name: "Write a model answer (1 AI use)" });
    await waitFor(() => expect(write).toBeEnabled());
    await user.click(write);
    expect(await screen.findByText("I'd like to talk about travel.")).toBeInTheDocument();
    expect(calls.find((c) => c.url === "/api/ai/template-answer")?.body).toEqual({ templateId: "t-presentation-master", taskId: "s1-a" });
  });
});

describe("TemplateDrawer", () => {
  it("opens beside the task, lets you switch template and closes", async () => {
    const user = userEvent.setup();
    const list = templatesFor(["presentation", "speaking"]);
    render(<TemplateDrawer templates={list} />);
    expect(screen.queryByRole("complementary", { name: "Templates" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Templates" }));
    const panel = screen.getByRole("complementary", { name: "Templates" });
    expect(within(panel).getByRole("heading", { name: "Introduction" })).toBeInTheDocument();
    await user.selectOptions(within(panel).getByLabelText("Template"), "t-presentation-experience");
    expect(within(panel).getByRole("heading", { name: "What you learnt" })).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Close templates" }));
    expect(screen.queryByRole("complementary", { name: "Templates" })).not.toBeInTheDocument();
  });
});

describe("TemplateText", () => {
  it("lays a master template out as one continuous text, a paragraph per block, with the gaps marked", () => {
    render(<TemplateText template={getTemplate("t-email-master")!} />);
    const text = screen.getByRole("region", { name: "Whole text" });
    expect(text.querySelectorAll("p").length).toBe(getTemplate("t-email-master")!.blocks.length);
    expect(text).toHaveTextContent("When it comes to [point 2], [your answer]. What makes this especially appealing");
    expect(within(text).getAllByText("[point 2]")[0].tagName).toBe("MARK");
  });
});

describe("C2 fillers and the filled-in example", () => {
  it("TemplateView lists the C2 fillers for each gap of a block", async () => {
    const user = userEvent.setup();
    render(<TemplateView template={getTemplate("t-email-master")!} />);
    const block = screen.getByRole("region", { name: "Point 1 of the task" });
    await user.click(within(block).getByText("C2 fillers"));
    expect(within(block).getByText("it would spare everyone a long and costly journey")).toBeVisible();
  });

  it("FilledExample shows the master filled in for a real task, paragraph by paragraph", () => {
    render(<FilledExample template={getTemplate("t-essay-master")!} />);
    const box = screen.getByRole("region", { name: "Filled-in example" });
    expect(box.querySelectorAll("p").length).toBe(5);
    expect(box).toHaveTextContent("Few questions polarise opinion quite as sharply as whether remote working");
  });
});

describe("TemplateDrill", () => {
  it("you fill only the gaps for a real task, see the whole text with its word count, and the AI marks each gap", async () => {
    const calls: { url: string; body?: { values?: Record<string, string> } }[] = [];
    const feedback = {
      level: "C1",
      summary: "Buen trabajo; afina el motivo.",
      gaps: [{ block: "Point 1 of the task", slot: "[reason]", verdict: "weak", comment: "Demasiado simple.", better: "it would foster a far stronger sense of team spirit" }],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
        const body = url.includes("/api/ai/status") ? { signedIn: true, configured: true, used: 0, limit: 500 } : { feedback };
        return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
      }),
    );
    const user = userEvent.setup();
    render(<TemplateDrill template={getTemplate("t-email-master")!} tasks={[{ id: "w1-a", text: "Write to Laura about the away day." }]} />);
    const card = screen.getByRole("region", { name: "Practise with a real task" });
    expect(within(card).getByText("Write to Laura about the away day.")).toBeInTheDocument();
    await user.type(within(card).getByRole("textbox", { name: "Greeting · [Name]" }), "Laura");
    await user.type(within(card).getByRole("textbox", { name: "Point 1 of the task · [reason]" }), "it is fun");
    expect(within(card).getByLabelText("Your text")).toHaveTextContent("Hi Laura,");
    expect(within(card).getByText(/words · minimum 50/)).toBeInTheDocument();
    const check = within(card).getByRole("button", { name: "Check my gaps (1 AI use)" });
    await waitFor(() => expect(check).toBeEnabled());
    await user.click(check);
    expect(await within(card).findByText("Level of your gaps: C1")).toBeInTheDocument();
    expect(within(card).getByText("it would foster a far stronger sense of team spirit")).toBeInTheDocument();
    const sent = calls.find((c) => c.url.includes("template-drill"))!.body!;
    expect(sent.values).toMatchObject({ "0:[Name]": "Laura", "2:[reason]": "it is fun" });
  });
});
