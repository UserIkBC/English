import { describe, expect, it } from "vitest";
import { pickStoryOfDay } from "./daily";

const stories = ["a", "b", "c", "d"].map((id) => ({ id }));
const day = (d: string) => new Date(`${d}T10:00:00`);

describe("pickStoryOfDay", () => {
  it("devuelve la misma historia durante todo el día", () => {
    const morning = pickStoryOfDay(stories, new Set(), new Date("2026-12-06T07:00:00"));
    const night = pickStoryOfDay(stories, new Set(), new Date("2026-12-06T23:30:00"));
    expect(morning?.id).toBe(night?.id);
  });

  it("cambia de un día al siguiente", () => {
    const today = pickStoryOfDay(stories, new Set(), day("2026-12-06"));
    const tomorrow = pickStoryOfDay(stories, new Set(), day("2026-12-07"));
    expect(today?.id).not.toBe(tomorrow?.id);
  });

  it("prefiere historias no leídas", () => {
    const read = new Set(["a", "b", "c"]);
    for (const d of ["2026-12-06", "2026-12-07", "2026-12-08"]) {
      expect(pickStoryOfDay(stories, read, day(d))?.id).toBe("d");
    }
  });

  it("si están todas leídas, sigue proponiendo una", () => {
    const read = new Set(["a", "b", "c", "d"]);
    expect(pickStoryOfDay(stories, read, day("2026-12-06"))).toBeDefined();
  });

  it("sin historias devuelve undefined", () => {
    expect(pickStoryOfDay([], new Set(), day("2026-12-06"))).toBeUndefined();
  });
});
