import { describe, expect, it } from "vitest";
import { newCardState, nextLevel, schedule, type LevelProgress } from "./srs";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 6, 10);

describe("schedule (FSRS)", () => {
  it("a new card rated good is due later and has one rep", () => {
    const c = schedule(newCardState(NOW), "good", NOW);
    expect(c.due).toBeGreaterThan(NOW);
    expect(c.reps).toBe(1);
  });

  it("again is due sooner than good", () => {
    const again = schedule(newCardState(NOW), "again", NOW);
    const good = schedule(newCardState(NOW), "good", NOW);
    expect(again.due).toBeLessThan(good.due);
  });
});

describe("nextLevel", () => {
  const start: LevelProgress = { level: "recognise", streak: 0, lastCorrectAt: null };

  it("two correct answers four days apart move recognise to recall", () => {
    const a = nextLevel(start, true, NOW, "use");
    const b = nextLevel(a, true, NOW + 4 * DAY, "use");
    expect(b.level).toBe("recall");
    expect(b.streak).toBe(0);
  });

  it("two correct answers on the same day do not move up", () => {
    const a = nextLevel(start, true, NOW, "use");
    const b = nextLevel(a, true, NOW + 60_000, "use");
    expect(b.level).toBe("recognise");
  });

  it("recall to use needs at least ten days between correct answers", () => {
    const recall: LevelProgress = { level: "recall", streak: 0, lastCorrectAt: null };
    const a = nextLevel(recall, true, NOW, "use");
    expect(nextLevel(a, true, NOW + 5 * DAY, "use").level).toBe("recall");
    expect(nextLevel(a, true, NOW + 10 * DAY, "use").level).toBe("use");
  });

  it("a mistake at use drops to recall", () => {
    const use: LevelProgress = { level: "use", streak: 1, lastCorrectAt: NOW };
    const p = nextLevel(use, false, NOW + DAY, "use");
    expect(p.level).toBe("recall");
    expect(p.streak).toBe(0);
  });

  it("never goes beyond max", () => {
    const a = nextLevel(start, true, NOW, "recognise");
    const b = nextLevel(a, true, NOW + 4 * DAY, "recognise");
    expect(b.level).toBe("recognise");
  });
});
