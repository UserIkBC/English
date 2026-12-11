import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getPref } from "@/vocab/prefs";
import { getTemplate, templatesFor } from "@/content/templates";
import { TEMPLATE_SCORES_KEY } from "./recall";
import { ModelAnswer } from "./ModelAnswer";
import { TemplateDrawer } from "./TemplateDrawer";
import { TemplateRecall } from "./TemplateRecall";
import { TemplateView } from "./TemplateView";

const template = getTemplate("t-presentation-core")!;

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
    expect(box).not.toHaveTextContent("something I feel quite strongly about");
    await user.type(within(box).getByLabelText("Type the sentence"), "I'd like to talk about travel, which is something I feel quite strongly about.");
    await user.click(within(box).getByRole("button", { name: "Check" }));
    expect(within(box).getByRole("status")).toHaveTextContent("100%");
    // The rest left empty: 1 of 5 lines right.
    for (let i = 0; i < 4; i++) {
      await user.click(within(box).getByRole("button", { name: "Next" }));
      await user.click(within(box).getByRole("button", { name: "Check" }));
    }
    await user.click(within(box).getByRole("button", { name: "Finish" }));
    expect(await within(box).findByText(/Your score: 20%/)).toBeInTheDocument();
    await waitFor(async () => expect(await getPref<Record<string, number>>(TEMPLATE_SCORES_KEY)).toEqual({ "t-presentation-core": 20 }));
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
    expect(calls.find((c) => c.url === "/api/ai/template-answer")?.body).toEqual({ templateId: "t-presentation-core", taskId: "s1-a" });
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
