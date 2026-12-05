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

    await u.click(screen.getByRole("button", { name: "Empezar simulacro" }));
    expect(await screen.findByText(/Tarea 1 de 11/)).toBeInTheDocument();
    expect(screen.getByRole("timer")).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Elige una respuesta");

    await u.click(within(screen.getByRole("radiogroup")).getAllByRole("radio")[0]);
    await u.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(await screen.findByText(/Tarea 2 de 11/)).toBeInTheDocument();

    expect(await screen.findByText("Nota orientativa", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText(/tareas sin hacer por tiempo/)).toBeInTheDocument();
    expect(screen.getByText(/no la nota oficial/)).toBeInTheDocument();

    await waitFor(async () => expect(await latestMock()).not.toBeNull());
    const mock = (await latestMock())!;
    expect(mock.score).toBeGreaterThanOrEqual(82);
    expect(mock.score).toBeLessThanOrEqual(210);
    expect(await getAttempts()).toHaveLength(2);

    const first = (await getAttempts())[0];
    expect(first.level).toBe("B2");
  }, 10000);
});
