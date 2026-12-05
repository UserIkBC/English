const base = { level: "C1", source: "bank" } as const;
const mcq = (n: number, answer = 0) => ({
  prompt: "Q?",
  options: Array.from({ length: n }, (_, i) => `o${i}`),
  answer,
  explanation: "e",
});
export const FIVE_GAPS = "One {{1}} two {{2}} three {{3}} four {{4}} five {{5}}.";

/** Un ítem válido mínimo por tipo. Solo para tests. */
export const valid = {
  "r-short-mc": { ...base, id: "sm-1", type: "r-short-mc", text: "Notice", options: ["a", "b", "c"], answer: 1, explanation: "e" },
  "r-gap-mc-1": { ...base, id: "g1-1", type: "r-gap-mc-1", sentence: "He {{1}} it.", options: ["a", "b", "c", "d"], answer: 2, explanation: "e" },
  "r-gap-mc-5": {
    ...base, id: "g5-1", type: "r-gap-mc-5", text: FIVE_GAPS,
    gaps: Array.from({ length: 5 }, () => ({ options: ["a", "b", "c", "d"], answer: 0, explanation: "e" })),
  },
  "r-open-gap-5": {
    ...base, id: "og-1", type: "r-open-gap-5", text: FIVE_GAPS,
    gaps: [{ accepted: ["which", "that"], explanation: "e" }, ...Array.from({ length: 4 }, () => ({ accepted: ["x"], explanation: "e" }))],
  },
  "r-mc-5": { ...base, id: "m5-1", type: "r-mc-5", text: "Long text", questions: Array.from({ length: 5 }, () => mcq(4)) },
  "r-mc-2": { ...base, id: "m2-1", type: "r-mc-2", text: "Text", questions: [mcq(3), mcq(4, 1)] },
  "r-missing-para": {
    ...base, id: "mp-1", type: "r-missing-para", text: FIVE_GAPS,
    options: ["p0", "p1", "p2", "p3", "p4", "p5"], answers: [2, 0, 5, 1, 3], explanations: ["a", "b", "c", "d", "e"],
  },
  "r-missing-sentence": {
    ...base, id: "ms-1", type: "r-missing-sentence", text: FIVE_GAPS,
    options: ["s0", "s1", "s2", "s3", "s4", "s5", "s6", "s7"], answers: [7, 0, 5, 1, 3], explanations: ["a", "b", "c", "d", "e"],
  },
  "r-multi-match": {
    ...base, id: "mm-1", type: "r-multi-match",
    texts: ["A", "B", "C", "D"].map((label) => ({ label, body: "body" })),
    prompts: Array.from({ length: 5 }, (_, i) => ({ text: "p", answer: i % 4, explanation: "e" })),
  },
} as const;
