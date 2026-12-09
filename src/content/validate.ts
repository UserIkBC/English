import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { readingItemSchema, type Level } from "./schema/reading";
import { listeningItemSchema } from "./schema/listening";
import { storySchema } from "./schema/story";
import { vocabEntrySchema } from "./schema/vocab";
import { writingPromptSchema } from "./schema/writing";
import { SPEAKING_PARTS, speakingItemSchema, type SpeakingPartId } from "./schema/speaking";

export type BankReport = {
  files: { type: string; count: number; levels: Partial<Record<Level, number>> }[];
  errors: string[];
  duplicateIds: string[];
  wrongType: string[];
};

const SECTIONS = {
  reading: readingItemSchema,
  listening: listeningItemSchema,
} as const;

/** Valida los archivos de content/<sección>. Lo usan los tests del banco y el script validate:content. */
export function validateBank(section: keyof typeof SECTIONS = "reading", root = path.join(process.cwd(), "content")): BankReport {
  const dir = path.join(root, section);
  const schema: z.ZodType<{ id: string; type: string; level: Level }> = SECTIONS[section];
  const report: BankReport = { files: [], errors: [], duplicateIds: [], wrongType: [] };
  const seen = new Set<string>();

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "audio-manifest.json").sort()) {
    const type = file.replace(/\.json$/, "");
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      report.errors.push(`${file}: JSON inválido (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      report.errors.push(`${file}: debe ser un array`);
      continue;
    }
    const levels: Partial<Record<Level, number>> = {};
    raw.forEach((item, i) => {
      const parsed = schema.safeParse(item);
      const id = (item as { id?: string })?.id ?? `#${i}`;
      if (!parsed.success) {
        const issues = parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ");
        report.errors.push(`${file} ${id}: ${issues}`);
        return;
      }
      const it = parsed.data;
      if (it.type !== type) report.wrongType.push(`${file} ${it.id}: es ${it.type}`);
      if (seen.has(it.id)) report.duplicateIds.push(it.id);
      seen.add(it.id);
      levels[it.level] = (levels[it.level] ?? 0) + 1;
    });
    report.files.push({ type, count: raw.length, levels });
  }
  return report;
}

export type StoriesReport = { count: number; errors: string[]; duplicateIds: string[]; levels: Partial<Record<Level, number>>; scenes: Record<string, number> };

/** Valida content/stories/*.json (cada archivo, un array de historias). */
export function validateStories(root = path.join(process.cwd(), "content")): StoriesReport {
  const dir = path.join(root, "stories");
  const report: StoriesReport = { count: 0, errors: [], duplicateIds: [], levels: {}, scenes: {} };
  const seen = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      report.errors.push(`${file}: JSON inválido (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      report.errors.push(`${file}: debe ser un array`);
      continue;
    }
    raw.forEach((s, i) => {
      const parsed = storySchema.safeParse(s);
      const id = (s as { id?: string })?.id ?? `#${i}`;
      if (!parsed.success) {
        report.errors.push(`${file} ${id}: ${parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
        return;
      }
      if (seen.has(id)) report.duplicateIds.push(id);
      seen.add(id);
      report.count++;
      report.levels[parsed.data.level] = (report.levels[parsed.data.level] ?? 0) + 1;
      report.scenes[parsed.data.cover.scene] = (report.scenes[parsed.data.cover.scene] ?? 0) + 1;
    });
  }
  return report;
}

export type VocabReport = {
  count: number;
  errors: string[];
  duplicateIds: string[];
  duplicateTerms: string[];
  byCategory: Record<string, number>;
  byLevel: Record<string, number>;
  byLegalArea: Record<string, number>;
};

/** Validates content/vocab/*.json (each file an array of entries). */
/** Terms that may appear in two categories (kept from before terms became unique across the bank). */
export const ALLOWED_DUPLICATE_TERMS = ["exit"];

export function validateVocab(root = path.join(process.cwd(), "content")): VocabReport {
  const dir = path.join(root, "vocab");
  const report: VocabReport = { count: 0, errors: [], duplicateIds: [], duplicateTerms: [], byCategory: {}, byLevel: {}, byLegalArea: {} };
  const ids = new Set<string>();
  const terms = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      report.errors.push(`${file}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      report.errors.push(`${file}: must be an array`);
      continue;
    }
    raw.forEach((x, i) => {
      const parsed = vocabEntrySchema.safeParse(x);
      const id = (x as { id?: string })?.id ?? `#${i}`;
      if (!parsed.success) {
        report.errors.push(`${file} ${id}: ${parsed.error.issues.map((m) => `${m.path.join(".")}: ${m.message}`).join("; ")}`);
        return;
      }
      const e = parsed.data;
      if (ids.has(e.id)) report.duplicateIds.push(e.id);
      ids.add(e.id);
      const key = e.term.toLowerCase();
      if (terms.has(key) && !ALLOWED_DUPLICATE_TERMS.includes(key)) report.duplicateTerms.push(`${e.category}:${key}`);
      terms.add(key);
      report.count++;
      report.byCategory[e.category] = (report.byCategory[e.category] ?? 0) + 1;
      report.byLevel[e.level] = (report.byLevel[e.level] ?? 0) + 1;
      if (e.legalArea) report.byLegalArea[e.legalArea] = (report.byLegalArea[e.legalArea] ?? 0) + 1;
    });
  }
  return report;
}

export type WritingReport = { count: Record<1 | 2, number>; errors: string[]; duplicateIds: string[] };

/** Validates content/writing/*.json (each file an array of prompts). */
export function validateWriting(root = path.join(process.cwd(), "content")): WritingReport {
  const dir = path.join(root, "writing");
  const report: WritingReport = { count: { 1: 0, 2: 0 }, errors: [], duplicateIds: [] };
  const ids = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      report.errors.push(`${file}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      report.errors.push(`${file}: must be an array`);
      continue;
    }
    raw.forEach((x, i) => {
      const parsed = writingPromptSchema.safeParse(x);
      const id = (x as { id?: string })?.id ?? `#${i}`;
      if (!parsed.success) {
        report.errors.push(`${file} ${id}: ${parsed.error.issues.map((m) => `${m.path.join(".")}: ${m.message}`).join("; ")}`);
        return;
      }
      if (ids.has(parsed.data.id)) report.duplicateIds.push(parsed.data.id);
      ids.add(parsed.data.id);
      report.count[parsed.data.part]++;
    });
  }
  return report;
}

export type SpeakingReport = { count: Record<SpeakingPartId, number>; errors: string[]; duplicateIds: string[] };

/** Validates content/speaking/*.json task files (each an array of tasks of any part; vocabulary.json is not a task file). */
export function validateSpeaking(root = path.join(process.cwd(), "content")): SpeakingReport {
  const dir = path.join(root, "speaking");
  const count = Object.fromEntries(SPEAKING_PARTS.map((p) => [p.id, 0])) as Record<SpeakingPartId, number>;
  const report: SpeakingReport = { count, errors: [], duplicateIds: [] };
  const ids = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "vocabulary.json").sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
    } catch (e) {
      report.errors.push(`${file}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(raw)) {
      report.errors.push(`${file}: must be an array`);
      continue;
    }
    raw.forEach((x, i) => {
      const parsed = speakingItemSchema.safeParse(x);
      const id = (x as { id?: string })?.id ?? `#${i}`;
      if (!parsed.success) {
        report.errors.push(`${file} ${id}: ${parsed.error.issues.map((m) => `${m.path.join(".")}: ${m.message}`).join("; ")}`);
        return;
      }
      if (ids.has(parsed.data.id)) report.duplicateIds.push(parsed.data.id);
      ids.add(parsed.data.id);
      report.count[parsed.data.part]++;
    });
  }
  return report;
}
