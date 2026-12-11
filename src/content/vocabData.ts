// Vocabulary bank, safe to import from client components (no "server-only").
import type { VocabEntry } from "./schema/vocab";
import vocabLegalMa from "../../content/vocab/legal-ma.json";
import vocabLegalContracts from "../../content/vocab/legal-contracts.json";
import vocabLegalCorporate from "../../content/vocab/legal-corporate.json";
import vocabLegalOther from "../../content/vocab/legal-other.json";
import vocabPhrasalVerbs from "../../content/vocab/phrasal-verbs.json";
import vocabFalseFriends from "../../content/vocab/false-friends.json";
import vocabCollocations from "../../content/vocab/collocations.json";
import vocabIdioms from "../../content/vocab/idioms.json";
import vocabExamPhrases from "../../content/vocab/exam-phrases.json";
import vocabLinkingFormal from "../../content/vocab/linking-formal.json";
import vocabGeneral from "../../content/vocab/general.json";
import vocabPhrasalVerbs2 from "../../content/vocab/phrasal-verbs-2.json";
import vocabCollocations2 from "../../content/vocab/collocations-2.json";
import vocabFalseFriends2 from "../../content/vocab/false-friends-2.json";
import vocabIdioms2 from "../../content/vocab/idioms-2.json";
import vocabConfusables from "../../content/vocab/confusables.json";
import vocabDependentPrepositions from "../../content/vocab/dependent-prepositions.json";
import vocabWordFormation from "../../content/vocab/word-formation.json";

const VOCAB = [...vocabLegalMa, ...vocabLegalContracts, ...vocabLegalCorporate, ...vocabLegalOther, ...vocabPhrasalVerbs, ...vocabFalseFriends, ...vocabCollocations, ...vocabIdioms, ...vocabLinkingFormal, ...vocabGeneral, ...vocabPhrasalVerbs2, ...vocabCollocations2, ...vocabFalseFriends2, ...vocabIdioms2, ...vocabConfusables, ...vocabDependentPrepositions, ...vocabWordFormation, ...vocabExamPhrases] as VocabEntry[];
const VOCAB_BY_ID = new Map(VOCAB.map((e) => [e.id, e]));

/** Entries are validated by the schema in tests and in `npm run validate:content`. */
export function getVocab(): VocabEntry[] {
  return VOCAB;
}

export function getVocabEntry(id: string): VocabEntry | undefined {
  return VOCAB_BY_ID.get(id);
}
