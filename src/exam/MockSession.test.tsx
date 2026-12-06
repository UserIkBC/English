import "fake-indexeddb/auto";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { getReadingItems } from "@/content/load";
import { _resetDbForTests, getAttempts } from "@/progress/attempts";
import { latestMock } from "@/progress/mocks";
import { MockSession } from "./MockSession";

afterEach(async () => {
  await _resetDbForTests();
});

describe("MockSession", () => {
  it("empieza en B2, exige responder, avanza y al agotarse el tiempo da la nota y la guarda", async () => {
    const u = userEvent.setup();
    render(<MockSession items={getReadingItems()} minutes={0.03} />);

    await u.click(screen.getByRole("button", { name: "Start mock exam" }));
    expect(await screen.findByText(/Task 1 of 11/)).toBeInTheDocument();
    expect(screen.getByRole("timer")).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose an answer");

    await u.click(within(screen.getByRole("radiogroup")).getAllByRole("radio")[0]);
    await u.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText(/Task 2 of 11/)).toBeInTheDocument();

    expect(await screen.findByText("Estimated score", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText(/tasks not done in time/)).toBeInTheDocument();
    expect(screen.getByText(/not an official Cambridge score/)).toBeInTheDocument();

    await waitFor(async () => expect(await latestMock()).not.toBeNull());
    const mock = (await latestMock())!;
    expect(mock.score).toBeGreaterThanOrEqual(82);
    expect(mock.score).toBeLessThanOrEqual(210);
    expect(await getAttempts()).toHaveLength(2);

    const first = (await getAttempts())[0];
    expect(first.level).toBe("B2");
  }, 10000);
});
