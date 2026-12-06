import { describe, expect, it } from "vitest";
import { looksSpanish } from "./language";
import { getListeningItems, getReadingItems, getStories } from "./load";
import { READING_TYPES } from "./schema/reading";
import { LISTENING_TYPES } from "./schema/listening";

type Field = [where: string, value: string];

/** Explanation-like fields of an exam item (not texts, options or transcripts). */
function itemFields(item: Record<string, unknown>): Field[] {
  const out: Field[] = [];
  const id = String(item.id);
  if (typeof item.explanation === "string") out.push([`${id} explanation`, item.explanation]);
  if (Array.isArray(item.explanations)) item.explanations.forEach((e, i) => out.push([`${id} explanations[${i}]`, String(e)]));
  for (const key of ["gaps", "questions", "prompts", "statements", "tasks"]) {
    const list = item[key];
    if (!Array.isArray(list)) continue;
    list.forEach((x, i) => {
      if (x && typeof x === "object" && typeof (x as { explanation?: unknown }).explanation === "string") {
        out.push([`${id} ${key}[${i}].explanation`, (x as { explanation: string }).explanation]);
      }
    });
  }
  return out;
}

describe("content is in English", () => {
  it("reading and listening explanations", () => {
    const fields = [...getReadingItems(), ...getListeningItems()].flatMap((i) => itemFields(i as unknown as Record<string, unknown>));
    expect(fields.length).toBeGreaterThan(100);
    const spanish = fields.filter(([, v]) => looksSpanish(v)).map(([w]) => w);
    expect(spanish).toEqual([]);
  });

  it("story theme, summary, reflection and question explanations", () => {
    const stories = getStories();
    expect(stories.length).toBe(30);
    const fields: Field[] = stories.flatMap((s) => [
      [`${s.id} theme`, s.theme] as Field,
      [`${s.id} summary`, s.summary] as Field,
      [`${s.id} reflection`, s.reflection] as Field,
      ...s.questions.map((q, i) => [`${s.id} questions[${i}].explanation`, q.explanation] as Field),
    ]);
    const spanish = fields.filter(([, v]) => looksSpanish(v)).map(([w]) => w);
    expect(spanish).toEqual([]);
  });

  it("exam task type names, descriptions and tips", () => {
    const fields: Field[] = [...READING_TYPES, ...LISTENING_TYPES].flatMap((t) => [
      [`${t.id} name`, t.name] as Field,
      [`${t.id} description`, t.description] as Field,
      [`${t.id} tip`, t.tip] as Field,
    ]);
    const spanish = fields.filter(([, v]) => looksSpanish(v)).map(([w]) => w);
    expect(spanish).toEqual([]);
  });
});
