import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { _resetDbForTests, getAttempts, recordAttempt } from "./attempts";
import { syncAttempts, type RemoteAttempt } from "./sync";

const base = { type: "r-short-mc" as const, level: "B2" as const, correct: 1, total: 1 };

afterEach(async () => {
  await _resetDbForTests();
});

describe("recordAttempt", () => {
  it("da a cada intento un identificador único", async () => {
    await recordAttempt({ ...base, itemId: "a", at: 1 });
    await recordAttempt({ ...base, itemId: "a", at: 2 });
    const all = await getAttempts();
    expect(all).toHaveLength(2);
    expect(all[0].uid).toBeTruthy();
    expect(all[0].uid).not.toBe(all[1].uid);
  });
});

describe("syncAttempts", () => {
  it("envía los intentos locales y guarda los que solo están en la cuenta", async () => {
    await recordAttempt({ ...base, itemId: "local", at: 10 });
    const remote: RemoteAttempt = { uid: "r-1", ...base, itemId: "remote", at: 5 };
    const send = vi.fn(async (local: RemoteAttempt[]) => [...local, remote]);

    const res = await syncAttempts(send);

    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0].map((a) => a.itemId)).toEqual(["local"]);
    expect(res).toEqual({ ok: true, added: 1 });
    expect((await getAttempts()).map((a) => a.itemId)).toEqual(["remote", "local"]);
  });

  it("no duplica intentos que ya están en los dos sitios", async () => {
    await recordAttempt({ ...base, itemId: "x", at: 1 });
    const send = async (local: RemoteAttempt[]) => local;
    await syncAttempts(send);
    await syncAttempts(send);
    expect(await getAttempts()).toHaveLength(1);
  });

  it("si falla la red no toca los datos locales", async () => {
    await recordAttempt({ ...base, itemId: "x", at: 1 });
    const res = await syncAttempts(async () => {
      throw new Error("offline");
    });
    expect(res).toEqual({ ok: false, added: 0 });
    expect(await getAttempts()).toHaveLength(1);
  });
});
