import { LEVELS, type Level, type ReadingType } from "@/content/schema/reading";
import type { ExamItem, ExamType } from "@/content/schema/exam";
import type { ListeningType } from "@/content/schema/listening";

/** Orden de tareas del simulacro: de lo breve a lo largo, como en el examen. Unos 40 minutos. */
export const MOCK_SEQUENCE: ReadingType[] = [
  "r-short-mc",
  "r-gap-mc-1",
  "r-short-mc",
  "r-gap-mc-1",
  "r-gap-mc-5",
  "r-open-gap-5",
  "r-mc-2",
  "r-missing-sentence",
  "r-multi-match",
  "r-missing-para",
  "r-mc-5",
];

export const MOCK_MINUTES = 40;

/** Listening: de lo breve a lo largo. Cada audio se puede escuchar dos veces, como en el examen. */
export const LISTENING_SEQUENCE: ListeningType[] = [
  "l-mc-1",
  "l-mc-1",
  "l-mc-1",
  "l-mc-2",
  "l-sentence",
  "l-mc-2",
  "l-match-1",
  "l-mc-5",
  "l-match-2",
];

export type MockKind = "reading" | "listening";

export const MOCKS: Record<MockKind, { title: string; sequence: ExamType[]; minutes: number; typeCount: number; maxPlays?: number }> = {
  reading: { title: "Reading", sequence: MOCK_SEQUENCE, minutes: MOCK_MINUTES, typeCount: 9 },
  listening: { title: "Listening", sequence: LISTENING_SEQUENCE, minutes: 40, typeCount: 6, maxPlays: 2 },
};
export const START_LEVEL: Level = "B2";

/** Adaptativo: con 75 % o más sube un nivel, con 40 % o menos baja uno. */
export function nextLevel(level: Level, ratio: number): Level {
  const i = LEVELS.indexOf(level);
  if (ratio >= 0.75) return LEVELS[Math.min(i + 1, LEVELS.length - 1)];
  if (ratio <= 0.4) return LEVELS[Math.max(i - 1, 0)];
  return level;
}

/**
 * Ítem para una tarea del simulacro. Del nivel pedido: reservado no visto → no visto → cualquiera.
 * Si no queda ninguno, el nivel más cercano (a igual distancia, el inferior). Nunca repite uno ya usado.
 */
export function pickMockItem<T extends ExamItem>(
  items: T[],
  type: ExamType,
  level: Level,
  seen: Set<string>,
  used: Set<string>,
): T | null {
  const pool = items.filter((i) => i.type === type && !used.has(i.id));
  const target = LEVELS.indexOf(level);
  const byDistance = [...LEVELS]
    .map((l, i) => ({ l, d: Math.abs(i - target), lower: i < target ? 0 : 1 }))
    .sort((a, b) => a.d - b.d || a.lower - b.lower);
  for (const { l } of byDistance) {
    const atLevel = pool.filter((i) => i.level === l);
    const choice =
      atLevel.filter((i) => i.reserved && !seen.has(i.id))[0] ??
      atLevel.filter((i) => !seen.has(i.id))[0] ??
      atLevel[0];
    if (choice) return choice;
  }
  return null;
}

/** Punto de la escala de Cambridge en el que un 60 % de aciertos sitúa al candidato. */
const LEVEL_MID: Record<Level, number> = { B1: 150, B2: 170, C1: 190, C2: 205 };

/**
 * Nota orientativa en la Cambridge English Scale (82-210).
 * Cada tarea aporta nivel + 40 × (acierto − 60 %), ponderada por su número de preguntas.
 */
export function estimateScore(tasks: { level: Level; correct: number; total: number }[]): number {
  const parts = tasks.reduce((n, t) => n + t.total, 0);
  if (parts === 0) return 82;
  const sum = tasks.reduce((s, t) => s + t.total * (LEVEL_MID[t.level] + 40 * (t.correct / t.total - 0.6)), 0);
  return Math.max(82, Math.min(210, Math.round(sum / parts)));
}

export function cefrFor(score: number): string {
  if (score >= 200) return "C2";
  if (score >= 180) return "C1";
  if (score >= 160) return "B2";
  if (score >= 140) return "B1";
  if (score >= 120) return "A2";
  if (score >= 100) return "A1";
  return "Por debajo de A1";
}

/** Preguntas habituales por tipo, para puntuar como falladas las tareas que no dio tiempo a hacer. */
export const TYPE_PARTS: Record<ExamType, number> = {
  "l-mc-1": 1,
  "l-mc-2": 2,
  "l-mc-5": 5,
  "l-sentence": 5,
  "l-match-1": 5,
  "l-match-2": 6,
  "r-short-mc": 1,
  "r-gap-mc-1": 1,
  "r-gap-mc-5": 5,
  "r-open-gap-5": 5,
  "r-mc-2": 2,
  "r-mc-5": 5,
  "r-missing-para": 5,
  "r-missing-sentence": 5,
  "r-multi-match": 6,
};

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
