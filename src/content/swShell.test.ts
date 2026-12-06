import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { VOCAB_CATEGORIES } from "./schema/vocab";

describe("service worker offline shell", () => {
  it("lists every vocabulary category so each opens offline", () => {
    const sw = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");
    const listed = sw.match(/const VOCAB_CATEGORIES = (\[[^\]]*\])/)?.[1];
    expect(listed).toBeDefined();
    expect(JSON.parse(listed!)).toEqual([...VOCAB_CATEGORIES]);
  });

  it("lists the writing pages and bumps the cache version", () => {
    const sw = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");
    for (const p of ['"/exam/writing"', '"/exam/writing/1"', '"/exam/writing/2"']) expect(sw).toContain(p);
    expect(sw).toContain('const VERSION = "v11"');
  });
});
