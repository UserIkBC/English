import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { CustomWordForm } from "./CustomWordForm";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

describe("CustomWordForm", () => {
  it("Save is disabled without a term and a translation", async () => {
    const user = userEvent.setup();
    render(<CustomWordForm />);
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("Term"), "gavel");
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("Spanish translation"), "mazo");
    expect(save).toBeEnabled();
  });

  it("warns when the term is already in the bank", async () => {
    const user = userEvent.setup();
    render(<CustomWordForm />);
    await user.type(screen.getByLabelText("Term"), "Put off");
    expect(screen.getByText(/already in the bank/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add the bank entry" })).toBeInTheDocument();
  });

  it("caps every field at the length the account accepts", () => {
    render(<CustomWordForm />);
    expect(screen.getByLabelText("Term")).toHaveAttribute("maxLength", "200");
    expect(screen.getByLabelText("Spanish translation")).toHaveAttribute("maxLength", "300");
    expect(screen.getByLabelText("Definition (optional)")).toHaveAttribute("maxLength", "1000");
    expect(screen.getByLabelText(/Example sentence/)).toHaveAttribute("maxLength", "1000");
    expect(screen.getByLabelText("Notes (optional)")).toHaveAttribute("maxLength", "2000");
  });
});
