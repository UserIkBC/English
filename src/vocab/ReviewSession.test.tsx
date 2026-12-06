import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { addToDeck } from "./deck";
import { ReviewSession } from "./ReviewSession";

const T0 = Date.now() - 60_000;

beforeEach(async () => {
  await addToDeck("v-pv-put-off", "bank", T0);
  await addToDeck("v-pv-call-off", "bank", T0);
});

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

async function startRecall() {
  const user = userEvent.setup();
  render(<ReviewSession rng={() => 0} />);
  await user.click(await screen.findByRole("radio", { name: "Recall" }));
  return user;
}

describe("ReviewSession", () => {
  it("a correct typed answer preselects Good", async () => {
    const user = await startRecall();
    const input = await screen.findByRole("textbox", { name: "Your answer" });
    const prompt = screen.getByTestId("prompt").textContent ?? "";
    await user.type(input, prompt.includes("aplazar") ? "put off" : "call off");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("button", { name: "Good" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Again" })).toHaveAttribute("aria-pressed", "false");
  });

  it("with Recall forced the mode is typing or gap-fill", async () => {
    await startRecall();
    await waitFor(() => expect(screen.getByTestId("mode")).toHaveTextContent(/type|gap/), { timeout: 3000 });
  });

  it("shows the summary after the last card", async () => {
    const user = await startRecall();
    for (let i = 0; i < 2; i++) {
      await screen.findByText(`${i + 1} of 2`);
      const input = await screen.findByRole("textbox", { name: "Your answer" });
      await user.type(input, "wrong");
      await user.click(screen.getByRole("button", { name: "Check" }));
      await user.click(screen.getByRole("button", { name: "Again" }));
    }
    await waitFor(() => expect(screen.getByText(/2 reviewed/)).toBeInTheDocument());
    expect(screen.getByText(/0 correct/)).toBeInTheDocument();
  });
});
