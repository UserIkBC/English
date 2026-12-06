import { describe, expect, it } from "vitest";
import { syncReadsBodySchema } from "./syncSchema";

describe("syncReadsBodySchema", () => {
  it("acepta ids de historia", () => {
    expect(syncReadsBodySchema.safeParse({ reads: ["s-the-hedge", "s-low-tide"] }).success).toBe(true);
  });

  it("rechaza ids con formato raro", () => {
    expect(syncReadsBodySchema.safeParse({ reads: ["<script>"] }).success).toBe(false);
    expect(syncReadsBodySchema.safeParse({ reads: [42] }).success).toBe(false);
  });
});
