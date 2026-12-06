import { describe, expect, it } from "vitest";
import { syncReadsBodySchema, syncVocabBodySchema } from "./syncSchema";

describe("syncReadsBodySchema", () => {
  it("acepta ids de historia", () => {
    expect(syncReadsBodySchema.safeParse({ reads: ["s-the-hedge", "s-low-tide"] }).success).toBe(true);
  });

  it("rechaza ids con formato raro", () => {
    expect(syncReadsBodySchema.safeParse({ reads: ["<script>"] }).success).toBe(false);
    expect(syncReadsBodySchema.safeParse({ reads: [42] }).success).toBe(false);
  });
});

describe("vocab sync prefs", () => {
  const body = { cards: [], reviews: [], custom: [], reports: [] };
  it("a body without prefs is valid", () => {
    expect(syncVocabBodySchema.safeParse(body).success).toBe(true);
  });
  it("a pref over 4000 characters is invalid", () => {
    expect(syncVocabBodySchema.safeParse({ ...body, prefs: [{ key: "practiceFilters", value: "x".repeat(5000), updatedAt: 1 }] }).success).toBe(false);
    expect(syncVocabBodySchema.safeParse({ ...body, prefs: [{ key: "practiceFilters", value: { verb: "get" }, updatedAt: 1 }] }).success).toBe(true);
  });
});
