import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmCard } from "./ConfirmCard";

vi.mock("./clientTools", () => ({ confirmDeckAction: () => Promise.reject(new Error("db closed")) }));

describe("ConfirmCard", () => {
  it("if changing the deck fails, it says so and Confirm can be pressed again", async () => {
    const onDone = vi.fn();
    const user = userEvent.setup();
    render(<ConfirmCard action={{ kind: "add", found: [{ itemId: "w1", term: "albeit" }], missing: [] }} onDone={onDone} />);
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(await screen.findByText("Couldn't change your deck, try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled();
    expect(onDone).not.toHaveBeenCalled();
  });
});
