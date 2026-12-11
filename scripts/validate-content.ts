import { getPronunciationItems } from "../src/content/pronunciation";
import { getGrammarLessons } from "../src/content/grammar";
import { getTemplates } from "../src/content/templates";
import { validateBank, validateSpeaking, validateStories, validateVocab, validateWriting } from "../src/content/validate";

let failed = false;
for (const section of ["reading", "listening"] as const) {
  const r = validateBank(section);
  console.log(`\n${section.toUpperCase()}`);
  for (const f of r.files) {
    const lv = (["B1", "B2", "C1", "C2"] as const).map((l) => `${l}:${f.levels[l] ?? 0}`).join(" ");
    console.log(`${f.type.padEnd(20)} ${String(f.count).padStart(4)}  ${lv}`);
  }
  console.log(`Total: ${r.files.reduce((n, f) => n + f.count, 0)} ítems`);
  const problems = [...r.errors, ...r.duplicateIds.map((d) => `id duplicado: ${d}`), ...r.wrongType];
  if (problems.length) {
    console.error("\nProblemas:\n" + problems.join("\n"));
    failed = true;
  }
}
const st = validateStories();
console.log(`\nHISTORIAS\n${st.count} historias  ${(["B1", "B2", "C1", "C2"] as const).map((l) => `${l}:${st.levels[l] ?? 0}`).join(" ")}`);
const storyProblems = [...st.errors, ...st.duplicateIds.map((d) => `id duplicado: ${d}`)];
if (storyProblems.length) {
  console.error("\nProblemas:\n" + storyProblems.join("\n"));
  failed = true;
}
const vb = validateVocab();
const fmt = (o: Record<string, number>) => Object.entries(o).map(([k, n]) => `${k}:${n}`).join(" ");
console.log(`\nVOCAB\n${vb.count} entries\n${fmt(vb.byCategory)}\n${fmt(vb.byLevel)}\nlegal areas: ${fmt(vb.byLegalArea)}`);
const vocabProblems = [...vb.errors, ...vb.duplicateIds.map((d) => `duplicate id: ${d}`), ...vb.duplicateTerms.map((d) => `duplicate term: ${d}`)];
if (vocabProblems.length) {
  console.error("\nProblems:\n" + vocabProblems.join("\n"));
  failed = true;
}
const wr = validateWriting();
console.log(`\nWRITING\nPart 1: ${wr.count[1]}  Part 2: ${wr.count[2]}`);
const writingProblems = [...wr.errors, ...wr.duplicateIds.map((d) => `duplicate id: ${d}`)];
if (writingProblems.length) {
  console.error("\nProblems:\n" + writingProblems.join("\n"));
  failed = true;
}
const sp = validateSpeaking();
console.log(`\nSPEAKING\n${fmt(sp.count)}`);
const speakingProblems = [...sp.errors, ...sp.duplicateIds.map((d) => `duplicate id: ${d}`)];
if (speakingProblems.length) {
  console.error("\nProblems:\n" + speakingProblems.join("\n"));
  failed = true;
}
if (failed) process.exit(1);
console.log("\nContenido válido.");

// Grammar lessons: the loader parses them and fails on any problem.
console.log(`Grammar: ${getGrammarLessons().length} lessons.`);
console.log(`Pronunciation: ${getPronunciationItems().length} sentences.`);
const templates = getTemplates();
console.log(`Templates: ${templates.length} (${templates.filter((t) => t.set === "master").length} master, ${templates.filter((t) => t.set === "variant").length} variants, ${templates.filter((t) => t.set === "phrases").length} phrase banks).`);
