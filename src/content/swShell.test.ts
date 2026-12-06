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
});
