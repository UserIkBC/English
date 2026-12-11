import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import type { SpeakingItem } from "@/content/schema/speaking";
import { getSpeakings } from "./attempts";
import { SpeakingRecorder, type Recorder } from "./SpeakingRecorder";

afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const item: SpeakingItem = { id: "s1-x", part: "presentation", topic: "travel", title: "A journey", points: ["a", "b", "c"] };
const feedback = {
  transcript: "I went to Rome. It were great.",
  answeredTask: true,
  overall: { scale: 178, cefr: "B2" },
  criteria: {
    pronunciationFluency: { score: 4, comment: "Buena fluidez." },
    languageResource: { score: 3, comment: "Algún error." },
    discourseManagement: { score: 4, comment: "Bien." },
  },
  errors: [{ quote: "It were great", correction: "It was great", explanation: "Pasado de be." }],
  strengths: ["Organizado."],
  improved: "I went to Rome, and it was great.",
  tips: ["Usa más conectores."],
};

/** A recorder that "records" instantly and gives back a fixed blob. */
const fakeRecorder = (): Recorder => ({
  start: async () => {},
  stop: async () => new Blob([new Uint8Array(2000)], { type: "audio/webm" }),
  cancel: () => {},
});

describe("SpeakingRecorder", () => {
  it("records, sends the answer for feedback, shows it and saves it", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(feedback), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const onGraded = vi.fn();
    const user = userEvent.setup();
    render(<SpeakingRecorder item={item} createRecorder={fakeRecorder} convert={async (b) => b} onGraded={onGraded} />);
    await user.click(screen.getByRole("button", { name: "Record your answer" }));
    expect(screen.getByText(/1:00|0:5\d/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await user.click(await screen.findByRole("button", { name: "Get feedback" }));
    const fb = await screen.findByRole("region", { name: "Speaking feedback" });
    expect(within(fb).getByText(/178/)).toBeInTheDocument();
    expect(within(fb).getByText("Pronunciation and fluency")).toBeInTheDocument();
    expect(within(fb).getByText("I went to Rome, and it was great.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/ai/grade-speaking");
    expect((init.body as FormData).get("itemId")).toBe("s1-x");
    expect((await getSpeakings()).map((s) => s.itemId)).toEqual(["s1-x"]);
    expect(onGraded).toHaveBeenCalledTimes(1);
  });

  it("shows the server's message when grading fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Sign in to use AI." }), { status: 401 })));
    const user = userEvent.setup();
    render(<SpeakingRecorder item={item} createRecorder={fakeRecorder} convert={async (b) => b} />);
    await user.click(screen.getByRole("button", { name: "Record your answer" }));
    await user.click(screen.getByRole("button", { name: "Stop" }));
    await user.click(await screen.findByRole("button", { name: "Get feedback" }));
    expect(await screen.findByText("Sign in to use AI.")).toBeInTheDocument();
  });

  it("explains when the microphone can't be used", async () => {
    const user = userEvent.setup();
    const denied = (): Recorder => ({ start: async () => Promise.reject(new Error("NotAllowedError")), stop: async () => new Blob(), cancel: () => {} });
    render(<SpeakingRecorder item={item} createRecorder={denied} convert={async (b) => b} />);
    await user.click(screen.getByRole("button", { name: "Record your answer" }));
    expect(await screen.findByText(/allow the microphone/i)).toBeInTheDocument();
  });
});
