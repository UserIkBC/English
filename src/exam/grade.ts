import type { ReadingItem } from "@/content/schema/reading";

/**
 * Respuesta del usuario:
 * - r-short-mc, r-gap-mc-1: índice elegido o null
 * - r-open-gap-5: texto por hueco
 * - resto: índice por pregunta/hueco/enunciado, o null
 */
export type ReadingResponse = number | null | (number | null)[] | string[];

export type GradeResult = { correct: number; total: number; perPart: boolean[] };

export function normalizeOpenAnswer(s: string): string {
  return s
    .replace(/[‘’ʼ]/g, "'")
    .trim()
    .replace(/[.,;:!?]+$/, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Respuestas correctas por parte (índices) para los tipos de elección. */
function expectedIndices(item: ReadingItem): number[] {
  switch (item.type) {
    case "r-short-mc":
    case "r-gap-mc-1":
      return [item.answer];
    case "r-gap-mc-5":
      return item.gaps.map((g) => g.answer);
    case "r-mc-5":
    case "r-mc-2":
      return item.questions.map((q) => q.answer);
    case "r-missing-para":
    case "r-missing-sentence":
      return item.answers;
    case "r-multi-match":
      return item.prompts.map((p) => p.answer);
    case "r-open-gap-5":
      throw new Error("r-open-gap-5 no usa índices");
  }
}

export function partCount(item: ReadingItem): number {
  return item.type === "r-open-gap-5" ? item.gaps.length : expectedIndices(item).length;
}

function asArray(response: ReadingResponse, n: number): (number | string | null)[] {
  if (Array.isArray(response)) return response;
  return n === 1 ? [response] : Array(n).fill(null);
}

export function grade(item: ReadingItem, response: ReadingResponse): GradeResult {
  const n = partCount(item);
  const given = asArray(response, n);
  let perPart: boolean[];
  if (item.type === "r-open-gap-5") {
    perPart = item.gaps.map((g, i) => {
      const v = given[i];
      if (typeof v !== "string") return false;
      const norm = normalizeOpenAnswer(v);
      return norm !== "" && g.accepted.some((a) => normalizeOpenAnswer(a) === norm);
    });
  } else {
    perPart = expectedIndices(item).map((exp, i) => given[i] === exp);
  }
  return { correct: perPart.filter(Boolean).length, total: n, perPart };
}

export function isComplete(item: ReadingItem, response: ReadingResponse): { complete: boolean; missing: number[] } {
  const n = partCount(item);
  const given = asArray(response, n);
  const missing: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = given[i];
    const empty = v === null || v === undefined || (typeof v === "string" && v.trim() === "");
    if (empty) missing.push(i + 1);
  }
  return { complete: missing.length === 0, missing };
}
