import type { LegalArea, VocabCategory } from "@/content/schema/vocab";
import type { Level } from "./srs";

export const CATEGORY_LABEL: Record<VocabCategory, string> = {
  legal: "Legal English",
  "phrasal-verb": "Phrasal verbs",
  "false-friend": "False friends",
  collocation: "Collocations",
  idiom: "Idioms",
  "linking-formal": "Formal linking words",
  "general-c1": "C1 vocabulary",
};

export const LEGAL_AREA_LABEL: Record<LegalArea, string> = {
  ma: "M&A",
  contracts: "Contracts",
  corporate: "Company law",
  finance: "Banking and finance",
  "litigation-arbitration": "Litigation and arbitration",
  insolvency: "Insolvency",
  general: "General legal terms",
};

export const LEVEL_LABEL: Record<Level, string> = { recognise: "Recognise", recall: "Recall", use: "Use" };

/** Bank entries have a static page; words stored in the browser (mine:…, story:…) use /vocab/word. */
export const itemHref = (id: string) =>
  id.startsWith("mine:") || id.startsWith("story:") ? `/vocab/word?id=${encodeURIComponent(id)}` : `/vocab/item/${id}`;
