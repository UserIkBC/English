import { describe, expect, it } from "vitest";
import { validListening } from "@/test/listeningFixtures";
import { LISTENING_TYPES, VOICES, listeningItemSchema, voiceLang } from "./listening";

const ok = (x: unknown) => listeningItemSchema.safeParse(x).success;

describe("esquema de Listening", () => {
  it("hay 6 tipos y cada uno tiene nombre, descripción y consejo", () => {
    expect(LISTENING_TYPES).toHaveLength(6);
    for (const t of LISTENING_TYPES) expect(t.nombre && t.descripcion && t.consejo).toBeTruthy();
  });

  it("acepta un ítem válido de cada tipo", () => {
    for (const [k, v] of Object.entries(validListening)) expect(ok(v), k).toBe(true);
  });

  it("solo acepta voces de la lista y sabe su acento", () => {
    const bad = { ...validListening["l-mc-1"], clips: [{ segments: [{ speaker: "W", voice: "xx_nobody", text: "Hi" }] }] };
    expect(ok(bad)).toBe(false);
    expect(VOICES.length).toBeGreaterThanOrEqual(8);
    expect(voiceLang("bf_emma")).toBe("en-GB");
    expect(voiceLang("am_michael")).toBe("en-US");
  });

  it("exige el número de grabaciones de cada formato", () => {
    const m1 = validListening["l-match-1"];
    expect(ok({ ...m1, clips: m1.clips.slice(0, 4) })).toBe(false);
    const m2 = validListening["l-match-2"];
    expect(ok({ ...m2, clips: [...m2.clips, m2.clips[0]] })).toBe(false);
    expect(ok({ ...validListening["l-mc-5"], clips: [] })).toBe(false);
  });

  it("en completar frases cada respuesta tiene como máximo 3 palabras", () => {
    const s = validListening["l-sentence"];
    const gaps = [{ accepted: ["one two three four"], explanation: "e" }, ...s.gaps.slice(1)];
    expect(ok({ ...s, gaps })).toBe(false);
    expect(ok({ ...s, text: "Only {{1}} {{2}} {{3}} {{4}}." })).toBe(false);
  });

  it("en los emparejamientos las respuestas son distintas y están en rango", () => {
    const m1 = validListening["l-match-1"];
    expect(ok({ ...m1, answers: [0, 0, 1, 2, 3] })).toBe(false);
    expect(ok({ ...m1, answers: [0, 1, 2, 3, 8] })).toBe(false);
    const m2 = validListening["l-match-2"];
    expect(ok({ ...m2, tasks: [{ ...m2.tasks[0], answers: [1, 1, 2] }, m2.tasks[1]] })).toBe(false);
    expect(ok({ ...m2, explanations: ["1", "2"] })).toBe(false);
  });

  it("las preguntas de opción múltiple tienen 3 opciones, como en el examen", () => {
    const m = validListening["l-mc-2"];
    expect(ok({ ...m, questions: [{ ...m.questions[0], options: ["a", "b", "c", "d"] }, m.questions[1]] })).toBe(false);
  });
});
