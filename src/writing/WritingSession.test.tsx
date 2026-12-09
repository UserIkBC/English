import "fake-indexeddb/auto";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import type { WritingPrompt } from "@/content/schema/writing";
import { getWritings, saveWriting } from "./attempts";
import type { WritingFeedback } from "./feedback";
import { pickPrompt, WritingSession } from "./WritingSession";
import { WritingHistory } from "./WritingHome";

const failSave = vi.hoisted(() => ({ on: false }));
vi.mock("./attempts", async (importOriginal) => {
  const real = await importOriginal<typeof import("./attempts")>();
  return {
    ...real,
    saveWriting: (...args: Parameters<typeof real.saveWriting>) => (failSave.on ? Promise.reject(new Error("disk full")) : real.saveWriting(...args)),
  };
});

const essays: WritingPrompt[] = [
  { id: "w2-a", part: 2, topic: "work", question: "Question A about offices?", instruction: "Write an essay. Write at least 250 words." },
  { id: "w2-b", part: 2, topic: "city", question: "Question B about cars?", instruction: "Write an essay. Write at least 250 words." },
];

const feedback: WritingFeedback = {
  overall: { scale: 184, cefr: "C1" },
  criteria: {
    content: { score: 4, comment: "Contenido claro" },
    communicativeAchievement: { score: 4, comment: "Registro adecuado" },
    organisation: { score: 3, comment: "Faltan conectores" },
    language: { score: 4, comment: "Buen rango" },
  },
  errors: [{ quote: "depends of", correction: "depends on", explanation: "Depend va con on.", kind: "grammar" }],
  strengths: ["Ideas bien desarrolladas"],
  nextLevel: ["Usa más conectores", "Varía las estructuras"],
};

type Reply = { status: number; body: unknown };
function mockFetch(grade: Reply, status: Reply = { status: 200, body: { signedIn: true, configured: true, used: 1, limit: 50 } }) {
  const calls: { url: string; body?: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const r = url.includes("/api/ai/status") ? status : grade;
      return new Response(JSON.stringify(r.body), { status: r.status, headers: { "Content-Type": "application/json" } });
    }),
  );
  return calls;
}

beforeEach(() => {
  Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
});
afterEach(async () => {
  failSave.on = false;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const textarea = () => screen.getByLabelText("Your answer");

describe("pickPrompt", () => {
  it("picks a prompt not done before when there is one", () => {
    expect(pickPrompt(essays, new Set(["w2-a"]), () => 0).id).toBe("w2-b");
    expect(pickPrompt(essays, new Set(["w2-a", "w2-b"]), () => 0.99).id).toBe("w2-b");
  });
});

describe("WritingSession", () => {
  it("shows the word count and a warning under the minimum but still allows feedback", async () => {
    mockFetch({ status: 200, body: feedback });
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "It depends of the weather." } });
    expect(screen.getByText("5 words")).toBeInTheDocument();
    expect(screen.getByText("Under the recommended 250 words.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get feedback" })).toBeEnabled();
  });

  it("restores the draft after a remount", async () => {
    mockFetch({ status: 200, body: feedback });
    const first = render(<WritingSession part={2} prompts={essays} />);
    const q = (await screen.findByText(/Question [AB]/)).textContent;
    fireEvent.change(textarea(), { target: { value: "My half-written essay." } });
    first.unmount();
    render(<WritingSession part={2} prompts={essays} />);
    expect(await screen.findByDisplayValue("My half-written essay.")).toBeInTheDocument();
    expect(screen.getByText(/Question [AB]/).textContent).toBe(q);
  });

  it("timer is off by default and counts down 40 minutes when switched on", async () => {
    mockFetch({ status: 200, body: feedback });
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    expect(screen.queryByText("40:00")).toBeNull();
    vi.useFakeTimers();
    fireEvent.click(screen.getByLabelText("Timer (40 min)"));
    expect(screen.getByText("40:00")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(61_000));
    expect(screen.getByText("38:59")).toBeInTheDocument();
  });

  it("Get feedback saves the attempt, shows the feedback and clears the draft", async () => {
    const calls = mockFetch({ status: 200, body: feedback });
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "It depends of the weather." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    expect(await screen.findByText("C1 · 184")).toBeInTheDocument();
    const sent = calls.find((c) => c.url.includes("grade-writing"))!.body as { promptId: string; text: string };
    expect(sent.text).toBe("It depends of the weather.");
    const [saved] = await getWritings();
    expect(saved.result?.overall.scale).toBe(184);
    expect(saved.words).toBe(5);
    expect(Object.keys(localStorage).filter((k) => k.startsWith("writing-draft:"))).toEqual([]);
  });

  it("the answer box stops at 4000 characters and shows the count near the limit", async () => {
    mockFetch({ status: 200, body: feedback });
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    expect(textarea()).toHaveAttribute("maxLength", "4000");
    expect(screen.queryByText(/characters/)).toBeNull();
    fireEvent.change(textarea(), { target: { value: "a ".repeat(1800) } });
    expect(screen.getByText("3600 / 4000 characters")).toBeInTheDocument();
  });

  it("an older draft over 4000 characters can't be sent and says why", async () => {
    mockFetch({ status: 200, body: feedback });
    localStorage.setItem("writing-current:2", "w2-a");
    localStorage.setItem("writing-draft:2:w2-a", "word ".repeat(900));
    render(<WritingSession part={2} prompts={essays} />);
    expect(await screen.findByText("Too long: cut it to 4000 characters to get feedback.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get feedback" })).toBeDisabled();
  });

  it("the answer can't be changed while feedback is loading, so nothing typed is lost", async () => {
    let answer!: (r: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        url.includes("/api/ai/status")
          ? Promise.resolve(Response.json({ signedIn: true, configured: true, used: 1, limit: 50 }))
          : new Promise<Response>((r) => (answer = r)),
      ),
    );
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "Some text." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    await waitFor(() => expect(textarea()).toHaveAttribute("readonly"));
    await act(async () => answer(Response.json({ error: "Couldn't get feedback, try again." }, { status: 502 })));
    await waitFor(() => expect(textarea()).not.toHaveAttribute("readonly"));
    expect(textarea()).toHaveValue("Some text.");
  });

  it("if saving the attempt fails, the button comes back with a message and the text stays", async () => {
    mockFetch({ status: 200, body: feedback });
    failSave.on = true;
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "Some text." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    expect(await screen.findByText("Couldn't save your writing on this device. Your draft is still here — try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get feedback" })).toBeEnabled();
    expect(textarea()).toHaveValue("Some text.");
  });

  it("over the limit the attempt is saved without result and the exact message is shown", async () => {
    mockFetch({ status: 429, body: { error: "Daily AI limit reached — try again tomorrow.", kind: "limit" } });
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "Some text." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    expect(await screen.findByText(/Daily AI limit reached — try again tomorrow\./)).toBeInTheDocument();
    const [saved] = await getWritings();
    expect(saved.result).toBeNull();
    expect(saved.text).toBe("Some text.");
  });

  it("trying Get feedback again on the same draft updates one attempt instead of adding copies", async () => {
    mockFetch({ status: 200, body: feedback });
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "First try." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    await screen.findByRole("alert");
    fireEvent.change(textarea(), { target: { value: "First try, edited." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    await waitFor(async () => expect((await getWritings()).map((w) => w.text)).toEqual(["First try, edited."]));
  });

  it("offline the attempt is saved without calling the AI", async () => {
    const calls = mockFetch({ status: 200, body: feedback });
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    const user = userEvent.setup();
    render(<WritingSession part={2} prompts={essays} />);
    await screen.findByText(/Question [AB]/);
    fireEvent.change(textarea(), { target: { value: "Offline text." } });
    await user.click(screen.getByRole("button", { name: "Get feedback" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/^Offline\. Your writing is saved/);
    expect(calls.some((c) => c.url.includes("grade-writing"))).toBe(false);
    expect((await getWritings())[0].result).toBeNull();
  });
});

describe("WritingHistory", () => {
  it("an attempt without result can be graded later from the history", async () => {
    mockFetch({ status: 200, body: { ...feedback, errors: [] } });
    await saveWriting({ part: 2, promptId: "w2-a", text: "Later text.", words: 2, durationMs: 0, result: null, at: 10 }, 10);
    const user = userEvent.setup();
    render(<WritingHistory />);
    await user.click(await screen.findByRole("button", { name: "Get feedback" }));
    await waitFor(async () => expect((await getWritings())[0].result?.overall.cefr).toBe("C1"));
    expect(await screen.findByText("AI estimate — not an official Cambridge score.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "C1 · 184" })).toBeInTheDocument();
  });
});
