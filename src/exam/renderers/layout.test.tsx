import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getReadingItems } from "@/content/load";
import { READING_TYPES } from "@/content/schema/reading";
import { ReadingRenderer } from "./ReadingRenderer";

describe("ejercicio a dos columnas", () => {
  it("el texto va en el panel passage y las opciones en answers", () => {
    const item = getReadingItems("r-mc-5")[0];
    const { container } = render(<ReadingRenderer item={item} response={[]} onChange={() => {}} result={null} />);
    const passage = container.querySelector('[data-pane="passage"]')!;
    const answers = container.querySelector('[data-pane="answers"]')!;
    expect(passage).not.toBeNull();
    expect(answers).not.toBeNull();
    expect(passage.querySelectorAll('[role="radio"]')).toHaveLength(0);
    expect(answers.querySelectorAll('[role="radio"]').length).toBeGreaterThan(0);
  });

  it("todos los tipos usan el diseño dividido", () => {
    for (const t of READING_TYPES) {
      const item = getReadingItems(t.id)[0];
      const resp = t.id === "r-open-gap-5" ? ["", "", "", "", ""] : t.id === "r-short-mc" || t.id === "r-gap-mc-1" ? null : [];
      const { container, unmount } = render(<ReadingRenderer item={item} response={resp} onChange={() => {}} result={null} />);
      expect(container.querySelector('[data-layout="split"]'), t.id).not.toBeNull();
      unmount();
    }
  });
});
