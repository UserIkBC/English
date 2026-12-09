import { describe, expect, it } from "vitest";
import { getLegalPractice, getListeningItems, getReadingItems } from "./load";
import { legalTerms } from "./legalTheme";

describe("legal-themed exam items", () => {
  it("exam practice and mock exams never include legal-themed items", () => {
    for (const i of [...getReadingItems(), ...getListeningItems()]) expect(i.theme, i.id).toBeUndefined();
  });

  it("every item with 3 or more different legal terms is marked legal", () => {
    for (const i of [...getReadingItems(), ...getListeningItems()]) expect(legalTerms(JSON.stringify(i)).length, i.id).toBeLessThan(3);
  });

  it("the legal items are available for the Legal English section, by type", () => {
    const legal = getLegalPractice();
    expect(legal.length).toBeGreaterThan(30);
    expect(legal.every((i) => i.theme === "legal")).toBe(true);
    expect(getLegalPractice("r-mc-5").every((i) => i.type === "r-mc-5")).toBe(true);
  });

  it("legalTerms counts different terms, ignoring case", () => {
    expect(legalTerms("The Court and the court heard the lawyer and the contract.")).toEqual(["court", "lawyer", "contract"]);
    expect(legalTerms("a non-defining relative clause")).toEqual(["clause"]);
  });
});
