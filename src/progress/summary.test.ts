import { describe, expect, it } from "vitest";
import { currentStreak, readingSummary } from "./summary";

const day = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
const now = new Date(2026, 11, 10, 9);

describe("currentStreak", () => {
  it("es 0 sin actividad", () => {
    expect(currentStreak([], now)).toBe(0);
  });

  it("cuenta días seguidos que terminan hoy", () => {
    expect(currentStreak([day(8), day(9), day(10, 8)], now)).toBe(3);
  });

  it("sigue contando si la última actividad fue ayer", () => {
    expect(currentStreak([day(7), day(8), day(9)], now)).toBe(3);
  });

  it("un día sin actividad corta la racha", () => {
    expect(currentStreak([day(5), day(7), day(9)], now)).toBe(1);
  });

  it("varios intentos el mismo día cuentan como uno", () => {
    expect(currentStreak([day(10, 7), day(10, 8), day(10, 9)], now)).toBe(1);
  });

  it("es 0 si lo último fue anteayer", () => {
    expect(currentStreak([day(8)], now)).toBe(0);
  });
});

describe("readingSummary", () => {
  it("sin intentos no hay porcentaje", () => {
    expect(readingSummary([])).toEqual({ done: 0, accuracy: null });
  });

  it("suma aciertos de todas las partes y cuenta ejercicios distintos", () => {
    const a = [
      { itemId: "a", correct: 3, total: 5 },
      { itemId: "b", correct: 4, total: 5 },
      { itemId: "a", correct: 0, total: 0 },
    ];
    expect(readingSummary(a)).toEqual({ done: 2, accuracy: 70 });
  });
});
