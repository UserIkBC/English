/** Words that mark a text as legal English. Exam content should be general; legal texts belong in Legal English. */
const TERMS = [
  "law", "legal", "lawyer", "court", "contract", "judge", "litigation", "statute", "due diligence", "clause", "solicitor",
  "barrister", "tribunal", "plaintiff", "defendant", "counsel", "attorney", "senior partner", "regulator", "compliance",
  "indemnity", "liability", "arbitration", "jurisdiction",
];
const plural = (t: string) => (t.endsWith("y") ? `${t.slice(0, -1)}ies` : `${t}s`);
const FORMS = TERMS.flatMap((t) => [t, plural(t)]).sort((a, b) => b.length - a.length);
const RE = new RegExp(String.raw`\b(${FORMS.map((t) => t.replace(" ", String.raw`\s+`)).join("|")})\b`, "gi");

function base(word: string): string {
  const w = word.toLowerCase().replace(/\s+/g, " ");
  return TERMS.find((t) => t === w || plural(t) === w) ?? w;
}

/** The different legal terms in a text, in order of first appearance. */
export function legalTerms(text: string): string[] {
  const seen: string[] = [];
  for (const m of text.matchAll(RE)) {
    const b = base(m[0]);
    if (!seen.includes(b)) seen.push(b);
  }
  return seen;
}
