import "fake-indexeddb/auto";
import Dexie from "dexie";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getPref } from "@/vocab/prefs";
import type { Recorder } from "@/speaking/SpeakingRecorder";
import type { PronunciationItem } from "@/content/schema/pronunciation";
import { PRON_SCORES_KEY, PronunciationHome } from "./PronunciationPractice";

afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const items: (PronunciationItem & { src: string | null })[] = [
  { id: "p-th-1", focus: "The th sounds", tip: "Saca la lengua.", text: "I think there are three things.", voice: "bf_emma", src: null },
  { id: "p-th-2", focus: "The th sounds", tip: "Saca la lengua.", text: "Their father thought so.", voice: "bm_george", src: null },
  { id: "p-bv-1", focus: "B and V", tip: "Dientes y labio.", text: "Very valuable.", voice: "bf_emma", src: null },
];
const fakeRecorder = (): Recorder => ({ start: async () => {}, stop: async () => new Blob([new Uint8Array(2000)]), cancel: () => {} });
const feedback = { heard: "I tink there are tree tings.", score: 62, sounds: [{ word: "think", problem: "Dices /t/.", tip: "Lengua entre los dientes." }], comment: "Buen ritmo." };

describe("pronunciation practice", () => {
  it("groups sentences by sound, records a repetition, shows what was heard and saves the best score", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(feedback), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<PronunciationHome items={items} createRecorder={fakeRecorder} convert={async (b) => b} />);
    await user.click(screen.getByRole("button", { name: /The th sounds/ }));
    const card = screen.getByRole("region", { name: "Repeat the sentence" });
    expect(card).toHaveTextContent("I think there are three things.");
    expect(card).toHaveTextContent("Saca la lengua.");
    await user.click(within(card).getByRole("button", { name: "Record" }));
    await user.click(within(card).getByRole("button", { name: "Stop" }));
    await user.click(await within(card).findByRole("button", { name: "Check my pronunciation" }));
    const result = await within(card).findByRole("region", { name: "Pronunciation feedback" });
    expect(result).toHaveTextContent("62");
    expect(result).toHaveTextContent("I tink there are tree tings.");
    expect(result).toHaveTextContent(/think.*Dices \/t\/.*Lengua entre los dientes/);
    expect(fetchMock).toHaveBeenCalledWith("/api/ai/pronounce", expect.anything());
    await expect.poll(async () => (await getPref<Record<string, number>>(PRON_SCORES_KEY))?.["p-th-1"]).toBe(62);
    await user.click(within(card).getByRole("button", { name: "Next sentence" }));
    expect(screen.getByRole("region", { name: "Repeat the sentence" })).toHaveTextContent("Their father thought so.");
  });

  it("shows the server's message when the check fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "Daily AI limit reached — try again tomorrow." }), { status: 429 })));
    const user = userEvent.setup();
    render(<PronunciationHome items={items} createRecorder={fakeRecorder} convert={async (b) => b} />);
    await user.click(screen.getByRole("button", { name: /B and V/ }));
    const card = screen.getByRole("region", { name: "Repeat the sentence" });
    await user.click(within(card).getByRole("button", { name: "Record" }));
    await user.click(within(card).getByRole("button", { name: "Stop" }));
    await user.click(await within(card).findByRole("button", { name: "Check my pronunciation" }));
    expect(await within(card).findByRole("alert")).toHaveTextContent("Daily AI limit reached");
  });
});
