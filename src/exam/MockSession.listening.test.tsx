import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { getListeningItems } from "@/content/load";
import { _resetDbForTests } from "@/progress/attempts";
import { latestMock } from "@/progress/mocks";
import { MOCKS } from "./mock";
import { MockSession } from "./MockSession";

afterEach(async () => {
  await _resetDbForTests();
});

describe("MockSession de Listening", () => {
  it("explica las 2 escuchas, muestra audio con contador y guarda el resultado como Listening", async () => {
    const u = userEvent.setup();
    render(<MockSession kind="listening" items={getListeningItems()} minutes={0.02} />);
    expect(screen.getByText(/dos veces/)).toBeInTheDocument();

    await u.click(screen.getByRole("button", { name: "Empezar simulacro" }));
    expect(await screen.findByText(new RegExp(`Tarea 1 de ${MOCKS.listening.sequence.length}`))).toBeInTheDocument();
    expect(screen.getByText(/de 2/)).toBeInTheDocument();

    expect(await screen.findByText("Nota orientativa", {}, { timeout: 5000 })).toBeInTheDocument();
    await waitFor(async () => expect((await latestMock())?.kind).toBe("listening"));
  }, 10000);
});
