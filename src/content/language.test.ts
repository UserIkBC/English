import { describe, expect, it } from "vitest";
import { looksSpanish } from "./language";

describe("looksSpanish", () => {
  it("detecta marcas del español", () => {
    expect(looksSpanish("«Pick up» = aprender")).toBe(true);
    expect(looksSpanish("Para hacerlo, se usa el gerundio")).toBe(true);
    expect(looksSpanish("The café in the lobby")).toBe(true);
    expect(looksSpanish("¿Qué?")).toBe(true);
  });

  it("deja pasar el inglés", () => {
    expect(looksSpanish("“Pick up a language” means learning it naturally.")).toBe(false);
    expect(looksSpanish("No, the answer is B: the text says “no longer”.")).toBe(false);
    expect(looksSpanish("Use “con” only in Spanish")).toBe(false);
  });
});
