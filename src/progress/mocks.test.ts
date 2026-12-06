import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { _resetDbForTests, getAttempts, recordAttempt } from "./attempts";
import { getMocks, latestMock, recordMock, syncMocks, type MockResult } from "./mocks";

const base = { kind: "reading" as const, score: 184, cefr: "C1", correct: 20, total: 30, durationMs: 1000 };

afterEach(async () => {
  await _resetDbForTests();
});

describe("resultados de simulacros", () => {
  it("guarda resultados y devuelve el más reciente", async () => {
    await recordMock({ ...base, at: 1 });
    await recordMock({ ...base, score: 201, cefr: "C2", at: 3 });
    await recordMock({ ...base, score: 170, cefr: "B2", at: 2 });
    expect(await getMocks()).toHaveLength(3);
    expect((await latestMock())?.score).toBe(201);
  });

  it("sin resultados, latestMock es null", async () => {
    expect(await latestMock()).toBeNull();
  });

  it("los intentos guardados antes de añadir simulacros siguen ahí", async () => {
    await recordAttempt({ itemId: "x", type: "r-mc-5", level: "C1", correct: 1, total: 5, at: 1 });
    await recordMock({ ...base, at: 2 });
    expect(await getAttempts()).toHaveLength(1);
  });

  it("sincroniza: sube lo local y guarda lo que solo está en la cuenta, sin duplicar", async () => {
    await recordMock({ ...base, at: 10 });
    const remote: MockResult = { uid: "m-remote", ...base, score: 190, at: 5 };
    const send = vi.fn(async (local: MockResult[]) => [...local, remote]);
    expect(await syncMocks(send)).toEqual({ ok: true, added: 1 });
    expect(await syncMocks(send)).toEqual({ ok: true, added: 0 });
    expect(send.mock.calls[0][0]).toHaveLength(1);
    expect((await getMocks()).map((m) => m.score)).toEqual([190, 184]);
  });

  it("si falla la red no toca los datos locales", async () => {
    await recordMock({ ...base, at: 1 });
    expect(await syncMocks(async () => Promise.reject(new Error("offline")))).toEqual({ ok: false, added: 0 });
    expect(await getMocks()).toHaveLength(1);
  });
});

describe("simulacros por tipo", () => {
  afterEach(async () => {
    await _resetDbForTests();
  });
  it("latestMock filtra por Reading o Listening", async () => {
    const base = { cefr: "C1", correct: 1, total: 2, durationMs: 1 };
    await recordMock({ ...base, kind: "reading", score: 185, at: 1 });
    await recordMock({ ...base, kind: "listening", score: 172, at: 2 });
    expect((await latestMock("reading"))?.score).toBe(185);
    expect((await latestMock("listening"))?.score).toBe(172);
    expect((await latestMock())?.score).toBe(172);
  });
});
