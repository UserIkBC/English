import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getWritingPrompts, getSpeakingItems } from "@/content/load";
import { getWritings } from "@/writing/attempts";
import type { Recorder } from "@/speaking/SpeakingRecorder";
import { FullMock, FullSpeaking, FullWriting } from "./FullMockExam";

afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const writingFeedback = (scale: number) => ({
  overall: { scale, cefr: "C1" },
  criteria: { content: { score: 4, comment: "a" }, communicativeAchievement: { score: 4, comment: "a" }, organisation: { score: 4, comment: "a" }, language: { score: 4, comment: "a" } },
  errors: [],
  strengths: ["a"],
  nextLevel: ["a", "b"],
});
const speakingFeedback = {
  transcript: "Hello.",
  answeredTask: true,
  overall: { scale: 176, cefr: "B2" },
  criteria: { pronunciationFluency: { score: 4, comment: "a" }, languageResource: { score: 3, comment: "a" }, discourseManagement: { score: 4, comment: "a" } },
  errors: [],
  strengths: ["a"],
  improved: "Hello there.",
  tips: ["a"],
};
const fakeRecorder = (): Recorder => ({ start: async () => {}, stop: async () => new Blob([new Uint8Array(2000)]), cancel: () => {} });

describe("FullMock", () => {
  it("explains the four parts and starts with Reading", async () => {
    const user = userEvent.setup();
    render(<FullMock reading={[]} listening={[]} pool={{ prompts: getWritingPrompts(), speaking: (["presentation", "summary", "recommendation", "argument"] as const).flatMap((p) => getSpeakingItems(p)) }} />);
    expect(screen.getByText(/2 hours and 20 minutes/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start the full mock exam" }));
    const steps = await screen.findByRole("list", { name: "Exam sections" });
    expect(steps).toHaveTextContent("ReadingListeningWritingSpeaking");
    expect(screen.getByText("Reading", { selector: "[aria-current=step]" })).toBeInTheDocument();
  });

  it("Writing: both tasks under one clock, both marked, combined 25% email + 75% essay, and saved", async () => {
    const [email] = getWritingPrompts(1);
    const [essay] = getWritingPrompts(2);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        return new Response(JSON.stringify(writingFeedback(body.promptId === email.id ? 160 : 200)), { status: 200 });
      }),
    );
    const onDone = vi.fn();
    const user = userEvent.setup();
    render(<FullWriting email={email} essay={essay} onDone={onDone} />);
    expect(screen.getByText(/55 minutes for both tasks/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your email"), "Dear Sam, thanks for your message.");
    await user.type(screen.getByLabelText("Your essay"), "I partly agree with this statement.");
    await user.click(screen.getByRole("button", { name: "Finish Writing" }));
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(190));
    expect((await getWritings()).every((w) => w.result !== null)).toBe(true);
  });

  it("Speaking: one task per marked part; skipped tasks are left out of the average", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(speakingFeedback), { status: 200 })));
    const items = (["presentation", "summary", "recommendation", "argument"] as const).map((p) => getSpeakingItems(p)[0]);
    const onDone = vi.fn();
    const user = userEvent.setup();
    render(<FullSpeaking items={items} onDone={onDone} createRecorder={fakeRecorder} convert={async (b) => b} />);
    expect(screen.getByText("Task 1 of 4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Record your answer" }));
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await user.click(await screen.findByRole("button", { name: "Get feedback" }));
    await user.click(await screen.findByRole("button", { name: "Next Speaking task" }));
    for (let i = 0; i < 3; i++) await user.click(await screen.findByRole("button", { name: "Skip this task" }));
    expect(onDone).toHaveBeenCalledWith(176);
  });
});

describe("Writing and Speaking mock", () => {
  it("with only Writing and Speaking it explains those two parts and starts with Writing", async () => {
    const user = userEvent.setup();
    render(
      <FullMock
        stages={["writing", "speaking"]}
        reading={[]}
        listening={[]}
        pool={{ prompts: getWritingPrompts(), speaking: (["presentation", "summary", "recommendation", "argument"] as const).flatMap((p) => getSpeakingItems(p)) }}
      />,
    );
    expect(screen.queryByText(/Reading/)).toBeNull();
    expect(screen.getByText(/about 1 hour and 15 minutes/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start the Writing and Speaking mock" }));
    expect(await screen.findByRole("list", { name: "Exam sections" })).toHaveTextContent(/^WritingSpeaking$/);
    expect(screen.getByLabelText("Your email")).toBeInTheDocument();
  });
});
