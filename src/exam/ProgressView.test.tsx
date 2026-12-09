import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Attempt } from "@/progress/attempts";
import type { MockResult } from "@/progress/mocks";
import { examProgress } from "./progress";
import { ProgressView } from "./ProgressView";

const att = (type: string, correct: number, total: number): Attempt => ({ itemId: type, type: type as Attempt["type"], level: "B2", correct, total, at: 1 });
const mock = (kind: "reading" | "listening", score: number, at: number): MockResult => ({ uid: `${kind}${at}`, kind, score, cefr: "", correct: 1, total: 1, durationMs: 1, at });

describe("ProgressView", () => {
  it("with nothing done, says what to do first", () => {
    render(<ProgressView data={examProgress([], [], [])} />);
    expect(screen.getByText(/Do a mock exam/)).toBeInTheDocument();
  });

  it("shows the overall estimate, each skill's latest score and change, and links to the weakest types", () => {
    render(<ProgressView data={examProgress([att("r-mc-5", 2, 10)], [mock("reading", 170, 1), mock("reading", 176, 2), mock("listening", 184, 3)], [])} />);
    expect(screen.getByRole("region", { name: "Estimated level" })).toHaveTextContent("180");
    expect(screen.getByRole("region", { name: "Estimated level" })).toHaveTextContent("C1");
    const reading = screen.getByRole("region", { name: "Reading" });
    expect(reading).toHaveTextContent("176");
    expect(reading).toHaveTextContent("+6");
    const weak = screen.getByRole("region", { name: "Practise this" });
    expect(within(weak).getByRole("link", { name: "Long text, 5 questions (Reading)" })).toHaveAttribute("href", "/exam/reading/r-mc-5");
    expect(within(weak).getByText(/20%/)).toBeInTheDocument();
  });

  it("lists accuracy for every task type", () => {
    render(<ProgressView data={examProgress([], [], [])} />);
    expect(screen.getByRole("table", { name: "Accuracy by task type" }).querySelectorAll("tbody tr")).toHaveLength(15);
  });
});
