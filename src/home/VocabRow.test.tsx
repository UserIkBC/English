import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { addToDeck } from "@/vocab/deck";
import { VocabRow } from "./VocabRow";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

describe("VocabRow", () => {
  it("shows how many words are due today", async () => {
    await addToDeck("v-pv-put-off", "bank", Date.now() - 1000);
    await addToDeck("v-pv-call-off", "bank", Date.now() - 1000);
    render(<VocabRow />);
    expect(await screen.findByText("2 due today")).toBeInTheDocument();
  });

  it("invites you to start when the deck is empty", async () => {
    render(<VocabRow />);
    expect(await screen.findByText("Start your deck")).toBeInTheDocument();
  });
});
