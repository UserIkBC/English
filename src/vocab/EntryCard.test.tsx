import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { EntryCard } from "./EntryCard";
import { itemFromCustom } from "./items";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

describe("EntryCard", () => {
  it("caps the error report at the length the account accepts", async () => {
    const user = userEvent.setup();
    render(<EntryCard item={itemFromCustom({ id: "mine:1", term: "gavel", translation: "mazo", updatedAt: 1, deletedAt: null })} />);
    await user.click(screen.getByRole("button", { name: "Report an error" }));
    expect(screen.getByLabelText(/What is wrong/)).toHaveAttribute("maxLength", "2000");
  });
});
