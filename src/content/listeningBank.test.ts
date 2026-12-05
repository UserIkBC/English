import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LISTENING_TYPES } from "./schema/listening";
import { validateBank } from "./validate";
import { getListeningItems } from "./load";
import type { AudioManifest } from "./audio";

describe("banco de Listening", () => {
  const report = validateBank("listening");

  it("existe un archivo por cada tipo y todo cumple el esquema", () => {
    expect(report.files.map((f) => f.type).sort()).toEqual(LISTENING_TYPES.map((t) => t.id).sort());
    expect(report.errors).toEqual([]);
    expect(report.duplicateIds).toEqual([]);
    expect(report.wrongType).toEqual([]);
  });

  it("tanda 1: al menos 10 ítems por tipo, todos los niveles y 2 reservados", () => {
    for (const t of LISTENING_TYPES) {
      const items = getListeningItems(t.id);
      expect(items.length, t.id).toBeGreaterThanOrEqual(10);
      for (const lv of ["B1", "B2", "C1", "C2"] as const) expect(items.some((i) => i.level === lv), `${t.id} ${lv}`).toBe(true);
      expect(items.filter((i) => i.reserved).length, t.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("cada audio del manifiesto existe en public/", () => {
    const m = JSON.parse(readFileSync(path.join(process.cwd(), "content/listening/audio-manifest.json"), "utf8")) as AudioManifest;
    for (const e of Object.values(m)) expect(existsSync(path.join(process.cwd(), "public/audio/listening", e.file)), e.file).toBe(true);
  });

  it("los ítems sin audio generado llevan null para usar la voz del navegador", () => {
    for (const it of getListeningItems()) expect(it.audio).toHaveLength(it.clips.length);
  });
});
