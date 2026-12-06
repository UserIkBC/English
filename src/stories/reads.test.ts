import { afterEach, describe, expect, it, vi } from "vitest";
import { STORY_READ, getReadStories, markStoryRead, syncReads } from "./reads";

afterEach(() => localStorage.clear());

describe("syncReads", () => {
  it("envía las lecturas locales y guarda las que solo están en la cuenta", async () => {
    markStoryRead("s-local");
    const send = vi.fn(async (local: string[]) => [...local, "s-remote"]);
    const heard = vi.fn();
    window.addEventListener(STORY_READ, heard);

    const res = await syncReads(send);

    window.removeEventListener(STORY_READ, heard);
    expect(send).toHaveBeenCalledWith(["s-local"]);
    expect(res).toEqual({ ok: true, added: 1 });
    expect([...getReadStories()].sort()).toEqual(["s-local", "s-remote"]);
    expect(heard).toHaveBeenCalled();
  });

  it("si no hay nada nuevo no avisa a la interfaz", async () => {
    markStoryRead("s-a");
    const heard = vi.fn();
    window.addEventListener(STORY_READ, heard);
    const res = await syncReads(async (local) => local);
    window.removeEventListener(STORY_READ, heard);
    expect(res).toEqual({ ok: true, added: 0 });
    expect(heard).not.toHaveBeenCalled();
  });

  it("si el envío falla deja lo local como estaba", async () => {
    markStoryRead("s-a");
    const res = await syncReads(async () => {
      throw new Error("sin red");
    });
    expect(res).toEqual({ ok: false, added: 0 });
    expect([...getReadStories()]).toEqual(["s-a"]);
  });

  it("ignora ids remotos con formato no válido", async () => {
    const res = await syncReads(async () => ["s-ok", 42 as unknown as string, "<script>"]);
    expect(res.added).toBe(1);
    expect([...getReadStories()]).toEqual(["s-ok"]);
  });
});
