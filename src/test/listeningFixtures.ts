const base = { level: "B2", source: "bank" } as const;
const seg = (text = "Hello there.", voice = "bf_emma", speaker = "Woman") => ({ speaker, voice, text });
const clip = (...segments: ReturnType<typeof seg>[]) => ({ segments: segments.length ? segments : [seg()] });
const q = (answer = 0) => ({ prompt: "Q?", options: ["a", "b", "c"], answer, explanation: "e" });

/** Un ítem válido mínimo por tipo de Listening. Solo para tests. */
export const validListening = {
  "l-mc-1": { ...base, id: "lm1-1", type: "l-mc-1", context: "You hear a woman at a station.", clips: [clip(seg(), seg("Hi.", "bm_george", "Man"))], question: "Why?", options: ["a", "b", "c"], answer: 2, explanation: "e" },
  "l-mc-2": { ...base, id: "lm2-1", type: "l-mc-2", context: "You hear two colleagues.", clips: [clip()], questions: [q(), q(1)] },
  "l-mc-5": { ...base, id: "lm5-1", type: "l-mc-5", context: "You hear an interview.", clips: [clip()], questions: [q(), q(1), q(2), q(), q(1)] },
  "l-sentence": {
    ...base, id: "ls-1", type: "l-sentence", context: "You hear a talk.", clips: [clip()],
    text: "One {{1}}.\nTwo {{2}}.\nThree {{3}}.\nFour {{4}}.\nFive {{5}}.",
    gaps: [{ accepted: ["three words here"], explanation: "e" }, ...Array.from({ length: 4 }, () => ({ accepted: ["x"], explanation: "e" }))],
  },
  "l-match-1": {
    ...base, id: "lx1-1", type: "l-match-1", context: "Five people talk about work.", question: "Why did each speaker change job?",
    clips: Array.from({ length: 5 }, () => clip()),
    options: ["o0", "o1", "o2", "o3", "o4", "o5", "o6", "o7"], answers: [3, 0, 7, 1, 5], explanations: ["a", "b", "c", "d", "e"],
  },
  "l-match-2": {
    ...base, id: "lx2-1", type: "l-match-2", context: "Three people talk about holidays.",
    clips: Array.from({ length: 3 }, () => clip()),
    tasks: [
      { question: "What did each speaker enjoy?", options: ["a", "b", "c", "d", "e"], answers: [4, 0, 2] },
      { question: "What surprised each speaker?", options: ["a", "b", "c", "d", "e"], answers: [1, 3, 0] },
    ],
    explanations: ["1", "2", "3", "4", "5", "6"],
  },
} as const;
