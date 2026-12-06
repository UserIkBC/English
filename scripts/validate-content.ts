import { validateBank, validateStories } from "../src/content/validate";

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
if (failed) process.exit(1);
console.log("\nContenido válido.");
