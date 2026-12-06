import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChoiceList } from "./ChoiceList";
import { MatchTable } from "./MatchTable";
import { normalizeOpenAnswer, grade } from "../grade";
import { readingItemSchema, type ReadingItemOf } from "@/content/schema/reading";
import { valid } from "@/test/readingFixtures";
import { getReadingItems } from "@/content/load";

describe("revisión final", () => {
  it("ChoiceList baraja el orden mostrado de forma estable y conserva el índice original", () => {
    const opts = ["o0", "o1", "o2", "o3"];
    const picked: number[] = [];
    render(<ChoiceList seed="g5-1-0" label="x" options={opts} value={null} onChange={(i) => picked.push(i)} />);
    const shown = screen.getAllByRole("radio").map((b) => b.getAttribute("aria-label"));
    expect([...shown].sort()).toEqual(opts);
    expect(shown).not.toEqual(opts);
    screen.getByRole("radio", { name: "o2" }).click();
    expect(picked).toEqual([2]);
  });

  it("MatchTable marca como errónea la opción elegida equivocada tras corregir", () => {
    const item = readingItemSchema.parse(valid["r-multi-match"]) as ReadingItemOf<"r-multi-match">;
    render(<MatchTable item={item} value={[1, 1, 2, 3, 0]} onChange={() => {}} perPart={[false, true, true, true, true]} />);
    const group = screen.getByRole("radiogroup", { name: "Statement 1" });
    const chosen = group.querySelector('[aria-checked="true"]')!;
    expect(chosen.className).toContain("segWrong");
    const right = [...group.querySelectorAll("button")][0];
    expect(right.className).toContain("segRight");
  });

  it("normaliza un punto final separado por espacio", () => {
    expect(normalizeOpenAnswer("which .")).toBe("which");
  });

  it("los huecos abiertos aceptan todas las respuestas defendibles", () => {
    const og1 = getReadingItems("r-open-gap-5").find((i) => i.id === "r-open-gap-5-0001")!;
    expect(grade(og1, ["been", "parents", "because", "which", "the"]).correct).toBe(5);
    const og2 = getReadingItems("r-open-gap-5").find((i) => i.id === "r-open-gap-5-0002")!;
    expect(grade(og2, ["that", "against", "with", "rather", "that"]).correct).toBe(5);
  });

  it("los distractores defendibles se han sustituido", () => {
    const items = getReadingItems("r-gap-mc-5");
    const opts = (id: string, gap: number) =>
      (items.find((i) => i.id === id) as { gaps: { options: string[] }[] }).gaps[gap].options;
    expect(opts("r-gap-mc-5-0001", 0)).not.toContain("passed");
    expect(opts("r-gap-mc-5-0001", 3)).not.toContain("care");
    expect(opts("r-gap-mc-5-0002", 1)).not.toContain("travel");
    expect(opts("r-gap-mc-5-0002", 1)).not.toContain("drive");
    expect(opts("r-gap-mc-5-0002", 2)).not.toContain("guard");
    expect(opts("r-gap-mc-5-0002", 2)).not.toContain("secure");
    expect(opts("r-gap-mc-5-0003", 4)).not.toContain("married");
  });
});
