import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { WritingFeedback } from "./feedback";
import { FeedbackView } from "./FeedbackView";

const text = "I am agree with you. It depends of the weather.";
const feedback: WritingFeedback = {
  overall: { scale: 172, cefr: "B2" },
  criteria: {
    content: { score: 4, comment: "Contenido claro" },
    communicativeAchievement: { score: 3, comment: "Registro adecuado" },
    organisation: { score: 3, comment: "Faltan conectores" },
    language: { score: 3, comment: "Algunos errores" },
  },
  errors: [
    { quote: "depends of", correction: "depends on", explanation: "Depend va con on.", kind: "grammar" },
    { quote: "am agree", correction: "agree", explanation: "Agree es un verbo.", kind: "grammar" },
  ],
  strengths: ["Ideas claras"],
  nextLevel: ["Usa más conectores", "Varía las estructuras"],
};

describe("FeedbackView", () => {
  it("shows the estimate, the criteria and the disclaimer text exactly", () => {
    render(<FeedbackView text={text} feedback={feedback} />);
    expect(screen.getByText("B2 · 172")).toBeInTheDocument();
    expect(screen.getByText("AI estimate — not an official Cambridge score.")).toBeInTheDocument();
    expect(screen.getByText("Organisation")).toBeInTheDocument();
    expect(screen.getByText("Faltan conectores")).toBeInTheDocument();
    expect(screen.getByText("Usa más conectores")).toBeInTheDocument();
  });

  it("underlines each error quote in order and shows correction and explanation on click", async () => {
    const user = userEvent.setup();
    render(<FeedbackView text={text} feedback={feedback} />);
    const marks = screen.getAllByRole("button", { name: /^(am agree|depends of)$/ });
    expect(marks.map((m) => m.textContent)).toEqual(["am agree", "depends of"]);
    await user.click(marks[1]);
    expect(screen.getByText("depends on")).toBeInTheDocument();
    expect(screen.getByText("Depend va con on.")).toBeInTheDocument();
  });

  it("does not break when two errors overlap", () => {
    const fb = { ...feedback, errors: [...feedback.errors, { quote: "depends", correction: "x", explanation: "y", kind: "style" as const }] };
    render(<FeedbackView text={text} feedback={fb} />);
    expect(screen.getByText(/the weather\./)).toBeInTheDocument();
  });
});

describe("C2 structures", () => {
  it("lists the C2 structures used and the ones to try, only when the marking has them", () => {
    const fb = { ...feedback, c2: { used: ["Not only does it…"], toTry: ["Inversión: 'Were this to happen, …'"] } };
    const { unmount } = render(<FeedbackView text={text} feedback={fb} />);
    const box = screen.getByRole("region", { name: "C2 structures" });
    expect(box).toHaveTextContent("Not only does it…");
    expect(box).toHaveTextContent("Were this to happen");
    unmount();
    render(<FeedbackView text={text} feedback={feedback} />);
    expect(screen.queryByRole("region", { name: "C2 structures" })).toBeNull();
  });
});
