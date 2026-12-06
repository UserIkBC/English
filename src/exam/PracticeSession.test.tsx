import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { PracticeSession, missingMessage } from "./PracticeSession";
import { readingItemSchema, type ReadingItem } from "@/content/schema/reading";
import { valid } from "@/test/readingFixtures";
import { _resetDbForTests, getAttempts, recordAttempt } from "@/progress/attempts";

const item = (k: keyof typeof valid, over: Record<string, unknown> = {}): ReadingItem =>
  readingItemSchema.parse({ ...valid[k], ...over });

afterEach(async () => {
  await _resetDbForTests();
});

describe("missingMessage", () => {
  it("formatea preguntas y huecos pendientes", () => {
    expect(missingMessage("r-mc-5", [2, 4])).toBe("Answer questions 2 and 4 before checking.");
    expect(missingMessage("r-mc-5", [1, 2, 4])).toBe("Answer questions 1, 2 and 4 before checking.");
    expect(missingMessage("r-open-gap-5", [3])).toBe("Answer gap 3 before checking.");
    expect(missingMessage("r-missing-para", [1, 5])).toBe("Answer gaps 1 and 5 before checking.");
    expect(missingMessage("r-short-mc", [1])).toBe("Choose an answer before checking.");
  });
});

describe("PracticeSession", () => {
  it("no corrige si falta algo y dice qué falta", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-mc-2" items={[item("r-mc-2")]} />);
    await screen.findByText("Text");
    await u.click(screen.getAllByRole("radio", { name: "o0" })[0]);
    await u.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Answer question 2 before checking.");
    expect(screen.queryByText("Correct")).not.toBeInTheDocument();
    expect(await getAttempts()).toEqual([]);
  });

  it("corrige, muestra la explicación y guarda un intento", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc", { explanation: "Porque sí" })]} />);
    await screen.findByText("Notice");
    await u.click(screen.getByRole("radio", { name: "a" }));
    await u.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Incorrect")).toBeInTheDocument();
    expect(screen.getByText("Porque sí")).toBeInTheDocument();
    expect(screen.getByText(/Respuesta correcta: b/)).toBeInTheDocument();
    await waitFor(async () => expect(await getAttempts()).toHaveLength(1));
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("avisa cuando se han completado todos los ejercicios del nivel", async () => {
    await recordAttempt({ itemId: "sm-1", type: "r-short-mc", level: "C1", correct: 1, total: 1, at: 1 });
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc")]} />);
    expect(
      await screen.findByText("You have done every exercise at this level. We will go over them again, starting with the ones you got wrong."),
    ).toBeInTheDocument();
  });

  it("si no hay ejercicios del nivel lo dice y permite ver todos", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc", { level: "B1" })]} />);
    await screen.findByText("Notice");
    await u.click(screen.getByRole("button", { name: "C2" }));
    expect(screen.getByText("There are no exercises at this level yet")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Show all levels" }));
    expect(screen.getByText("Notice")).toBeInTheDocument();
  });

  it("sin almacenamiento avisa y sigue funcionando", async () => {
    const saved = globalThis.indexedDB;
    // @ts-expect-error simulamos navegación privada
    delete globalThis.indexedDB;
    await _resetDbForTests();
    try {
      const u = userEvent.setup();
      render(<PracticeSession type="r-short-mc" items={[item("r-short-mc")]} />);
      expect(await screen.findByText("Your progress will not be saved in this browser")).toBeInTheDocument();
      await u.click(screen.getByRole("radio", { name: "b" }));
      await u.click(screen.getByRole("button", { name: "Check" }));
      expect(screen.getByText("Correct")).toBeInTheDocument();
    } finally {
      globalThis.indexedDB = saved;
    }
  });
});
