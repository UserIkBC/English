import "fake-indexeddb/auto";
import { render, screen, waitFor, within } from "@testing-library/react";
import Dexie from "dexie";
import { resetDb } from "@/progress/db";
import { getDeck } from "@/vocab/deck";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { Story } from "@/content/schema/story";
import { StoryReader } from "./StoryReader";
import { getReadStories } from "./reads";

const STORY: Story = {
  id: "s-test",
  title: "The test",
  level: "C1",
  theme: "Prueba",
  summary: "Resumen",
  cover: { scene: "lighthouse" },
  paragraphs: ["She finally gave up waiting.", "Then she got round to it."],
  expressions: [
    { text: "gave up", type: "phrasal verb", definition: "stopped trying", translation: "dejó de / renunció a", example: "He gave up smoking." },
    { text: "got round to", type: "phrasal verb", definition: "finally did", translation: "encontró el momento de", example: "I never got round to calling." },
  ],
  questions: [
    { prompt: "What did she give up?", options: ["Waiting", "Smoking", "Work"], answer: 0, explanation: "Dejó de esperar." },
    { prompt: "Q2", options: ["a", "b", "c"], answer: 1, explanation: "x" },
    { prompt: "Q3", options: ["a", "b", "c"], answer: 2, explanation: "y" },
  ],
  reflection: "¿Cuándo vale la pena rendirse?",
};

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("StoryReader", () => {
  it("al tocar una expresión clave muestra su ficha y se puede cerrar", async () => {
    const u = userEvent.setup();
    render(<StoryReader story={STORY} />);
    await u.click(screen.getByRole("button", { name: "gave up" }));
    const card = screen.getByRole("dialog", { name: "gave up" });
    expect(card).toHaveTextContent("Phrasal verb");
    expect(card).toHaveTextContent("dejó de / renunció a");
    expect(card).toHaveTextContent("stopped trying");
    expect(card).toHaveTextContent("He gave up smoking.");
    await u.click(within(card).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("corrige las preguntas de comprensión y muestra la reflexión", async () => {
    const u = userEvent.setup();
    render(<StoryReader story={STORY} />);
    expect(screen.getByText("¿Cuándo vale la pena rendirse?")).toBeInTheDocument();
    await u.click(within(screen.getByRole("radiogroup", { name: "Question 1" })).getByRole("radio", { name: /Waiting/ }));
    await u.click(screen.getByRole("button", { name: "Check answers" }));
    expect(screen.getByText("Dejó de esperar.")).toBeInTheDocument();
    expect(screen.getByText(/1 of 3/)).toBeInTheDocument();
  });

  it("marcar como leída la guarda en el dispositivo", async () => {
    const u = userEvent.setup();
    render(<StoryReader story={STORY} />);
    await u.click(screen.getByRole("button", { name: "Mark as read" }));
    expect(getReadStories().has("s-test")).toBe(true);
    expect(screen.getByText(/Read/)).toBeInTheDocument();
  });

  it("adds an expression from its card to the vocabulary", async () => {
    const u = userEvent.setup();
    render(<StoryReader story={STORY} />);
    await u.click(screen.getByRole("button", { name: "gave up" }));
    await u.click(await within(screen.getByRole("dialog", { name: "gave up" })).findByRole("button", { name: "Add to vocabulary" }, { timeout: 3000 }));
    await waitFor(async () => expect((await getDeck()).map((c) => c.origin)).toEqual(["story:s-test"]), { timeout: 3000 });
    expect(await within(screen.getByRole("dialog")).findByText("In your vocabulary ✓", {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it("adds all key expressions at once", async () => {
    const u = userEvent.setup();
    render(<StoryReader story={STORY} />);
    await u.click(await screen.findByRole("button", { name: "Add all key expressions" }));
    await waitFor(async () => expect(await getDeck()).toHaveLength(2), { timeout: 3000 });
  });
});
