import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PhrasesUsed } from "./PhrasesUsed";

describe("PhrasesUsed", () => {
  it("lists the useful exam phrases found in your text", () => {
    render(<PhrasesUsed text="I am writing to ask about the course. I look forward to hearing from you." />);
    const box = screen.getByRole("region", { name: "Useful phrases you used" });
    expect(box).toHaveTextContent("I am writing to");
    expect(box).toHaveTextContent("I look forward to hearing from you");
  });

  it("when you used none, suggests some for that part of the exam", () => {
    render(<PhrasesUsed text="I like it because it is good." section="speaking" />);
    const box = screen.getByRole("region", { name: "Useful phrases you used" });
    expect(box).toHaveTextContent(/None yet/);
    expect(screen.getByRole("link", { name: /useful phrases/i })).toHaveAttribute("href", "/exam/phrases#speaking");
  });
});
