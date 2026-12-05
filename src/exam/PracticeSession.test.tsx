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
    expect(missingMessage("r-mc-5", [2, 4])).toBe("Responde la pregunta 2 y la 4 antes de comprobar.");
    expect(missingMessage("r-mc-5", [1, 2, 4])).toBe("Responde las preguntas 1, 2 y 4 antes de comprobar.");
    expect(missingMessage("r-open-gap-5", [3])).toBe("Responde el hueco 3 antes de comprobar.");
    expect(missingMessage("r-missing-para", [1, 5])).toBe("Responde el hueco 1 y el 5 antes de comprobar.");
    expect(missingMessage("r-short-mc", [1])).toBe("Elige una respuesta antes de comprobar.");
  });
});

describe("PracticeSession", () => {
  it("no corrige si falta algo y dice qué falta", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-mc-2" items={[item("r-mc-2")]} />);
    await screen.findByText("Text");
    await u.click(screen.getAllByRole("radio", { name: "o0" })[0]);
    await u.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Responde la pregunta 2 antes de comprobar.");
    expect(screen.queryByText("Correcto")).not.toBeInTheDocument();
    expect(await getAttempts()).toEqual([]);
  });

  it("corrige, muestra la explicación y guarda un intento", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc", { explanation: "Porque sí" })]} />);
    await screen.findByText("Notice");
    await u.click(screen.getByRole("radio", { name: "a" }));
    await u.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(screen.getByText("Incorrecto")).toBeInTheDocument();
    expect(screen.getByText("Porque sí")).toBeInTheDocument();
    expect(screen.getByText(/Respuesta correcta: b/)).toBeInTheDocument();
    await waitFor(async () => expect(await getAttempts()).toHaveLength(1));
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
  });

  it("avisa cuando se han completado todos los ejercicios del nivel", async () => {
    await recordAttempt({ itemId: "sm-1", type: "r-short-mc", level: "C1", correct: 1, total: 1, at: 1 });
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc")]} />);
    expect(
      await screen.findByText("Has completado todos los ejercicios de este nivel. Repasamos empezando por los que fallaste."),
    ).toBeInTheDocument();
  });

  it("si no hay ejercicios del nivel lo dice y permite ver todos", async () => {
    const u = userEvent.setup();
    render(<PracticeSession type="r-short-mc" items={[item("r-short-mc", { level: "B1" })]} />);
    await screen.findByText("Notice");
    await u.click(screen.getByRole("button", { name: "C2" }));
    expect(screen.getByText("Aún no hay ejercicios de este nivel")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Ver todos los niveles" }));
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
      expect(await screen.findByText("Tu progreso no se guardará en este navegador")).toBeInTheDocument();
      await u.click(screen.getByRole("radio", { name: "b" }));
      await u.click(screen.getByRole("button", { name: "Comprobar" }));
      expect(screen.getByText("Correcto")).toBeInTheDocument();
    } finally {
      globalThis.indexedDB = saved;
    }
  });
});
