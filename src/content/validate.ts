import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { readingItemSchema, type Level } from "./schema/reading";

export type BankReport = {
  files: { type: string; count: number; levels: Partial<Record<Level, number>> }[];
  errors: string[];
  duplicateIds: string[];
  wrongType: string[];
};

/** Valida todos los archivos de content/reading. Lo usan el test del banco y el script validate:content. */
export function validateBank(dir = path.join(process.cwd(), "content", "reading")): BankReport {
  const report: BankReport = { files: [], errors: [], duplicateIds: [], wrongType: [] };
  const seen = new Set<string>();

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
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
      const parsed = readingItemSchema.safeParse(item);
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
