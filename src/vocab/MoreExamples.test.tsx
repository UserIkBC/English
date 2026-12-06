import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getExtraExamples } from "./extraExamples";
import { MoreExamples } from "./MoreExamples";

const sentences = ["We put off the launch.", "They put off hiring.", "She put off the decision."];

function mockFetch(status: { signedIn: boolean; configured: boolean; used: number; limit: number }) {
  const calls: { url: string; body?: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const body = url.includes("/api/ai/status") ? status : { sentences };
      return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    }),
  );
  return calls;
}

beforeEach(() => Object.defineProperty(navigator, "onLine", { value: true, configurable: true }));
afterEach(async () => {
  vi.unstubAllGlobals();
  await resetDb();
  await Dexie.delete("english");
});

describe("MoreExamples", () => {
  it("MoreExamples shows 3 sentences, Save stores one, and the buttons respect useAiStatus", async () => {
    const calls = mockFetch({ signedIn: true, configured: true, used: 0, limit: 50 });
    const user = userEvent.setup();
    render(<MoreExamples itemId="v-pv-put-off" />);
    const more = await screen.findByRole("button", { name: "More examples" });
    await waitFor(() => expect(more).toBeEnabled());
    await user.click(more);
    for (const s of sentences) expect(await screen.findByText(s)).toBeInTheDocument();
    expect(calls.find((c) => c.url.includes("/api/ai/examples"))!.body).toEqual({ itemId: "v-pv-put-off" });
    expect(await getExtraExamples("v-pv-put-off")).toEqual([]);
    await user.click(screen.getAllByRole("button", { name: "Save" })[1]);
    await waitFor(async () => expect((await getExtraExamples("v-pv-put-off")).map((e) => e.sentence)).toEqual(["They put off hiring."]));
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("signed out, the button is disabled and says why", async () => {
    mockFetch({ signedIn: false, configured: true, used: 0, limit: 50 });
    render(<MoreExamples itemId="v-pv-put-off" />);
    expect(await screen.findByText("Sign in to use AI.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More examples" })).toBeDisabled();
  });
});
