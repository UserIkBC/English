"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LEGAL_AREAS, TOPICS, VOCAB_CATEGORIES, VOCAB_LEVELS, type LegalArea } from "@/content/schema/vocab";
import { getVocab } from "@/content/vocabData";
import { Button } from "@/components/ui/Button";
import { addToDeck } from "./deck";
import { resolveItems, type VocabItem } from "./items";
import { CATEGORY_LABEL, itemHref, LEGAL_AREA_LABEL, TOPIC_LABEL } from "./labels";
import {
  ALL_MODES,
  buildPractice,
  matchPractice,
  PRACTICE_COUNTS,
  practiceFacets,
  type DeckFilter,
  type PracticeFilters,
  type PracticeStep,
} from "./practice";
import { PRACTICE_FILTERS_KEY, setPref } from "./prefs";
import { applicableModes, type Mode } from "./questions";
import { MODE_TITLE, QuestionView, Reveal } from "./QuestionView";
import { useDeck } from "./useDeck";
import styles from "./vocab.module.css";

const FILTER_LABEL: Record<string, string> = {
  categories: "Type",
  topics: "Topic",
  levels: "Level",
  verb: "Verb",
  particle: "Particle",
  area: "Legal area",
  deck: "Deck",
  search: "Search",
  includeOwn: "Include my own words",
};

const MODE_GROUPS: { label: string; modes: { mode: Mode; label: string }[] }[] = [
  {
    label: "Recognise",
    modes: [
      { mode: "flip-en", label: "Meaning (EN → ES)" },
      { mode: "flip-es", label: "Say it in English (ES → EN)" },
      { mode: "choice", label: "Definition → term" },
      { mode: "match", label: "Match pairs" },
    ],
  },
  {
    label: "Recall",
    modes: [
      { mode: "type", label: "Type the term" },
      { mode: "gap", label: "Fill the gap" },
    ],
  },
  {
    label: "Use",
    modes: [
      { mode: "context", label: "Correct usage" },
      { mode: "distinguish", label: "Confusable words" },
    ],
  },
  {
    label: "New",
    modes: [
      { mode: "particle", label: "Missing particle" },
      { mode: "form", label: "Word formation" },
    ],
  },
];

const DECK_OPTIONS: { value: DeckFilter; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "in", label: "In my deck" },
  { value: "out", label: "Not in my deck yet" },
];

const toggle = <T,>(xs: T[], x: T): T[] => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

type Result = { item: VocabItem; correct: boolean };

/** Free practice over a filtered selection. Nothing here touches the review schedule, except the Add buttons. */
export function PracticeSession({ initial, rng = Math.random }: { initial: PracticeFilters; rng?: () => number }) {
  const { deck, custom, extras, ready } = useDeck();
  const [f, setF] = useState<PracticeFilters>(initial);
  const [lastChanged, setLastChanged] = useState<string | null>(null);
  const [run, setRun] = useState<{ steps: PracticeStep[]; skipped: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<boolean | null | undefined>(undefined);
  const [results, setResults] = useState<Result[]>([]);

  const items = useMemo(() => {
    const ids = [...getVocab().map((e) => e.id), ...custom.map((w) => w.id)];
    return [...resolveItems(ids, custom, extras).values()];
  }, [custom, extras]);
  const deckIds = useMemo(() => new Set(deck.map((c) => c.itemId)), [deck]);
  const matched = useMemo(() => matchPractice(items, deckIds, f), [items, deckIds, f]);
  const facets = useMemo(() => practiceFacets(items, deckIds, f), [items, deckIds, f]);
  const fitting = useMemo(() => {
    const chosen = new Set(f.modes);
    return matched.filter((it) => applicableModes(it).some((m) => chosen.has(m))).length;
  }, [matched, f.modes]);

  const set = <K extends keyof PracticeFilters>(key: K, value: PracticeFilters[K]) => {
    setF((prev) => ({ ...prev, [key]: value }));
    if (key in FILTER_LABEL) setLastChanged(key);
  };

  function start(steps: { steps: PracticeStep[]; skipped: number }) {
    setRun(steps);
    setIndex(0);
    setAnswer(undefined);
    setResults([]);
  }

  async function begin() {
    // A note's word list is for this session only: don't keep it as the saved filters.
    await setPref(PRACTICE_FILTERS_KEY, { ...f, ids: [] });
    start(buildPractice(matched, f, items, rng));
  }

  function next() {
    const step = run!.steps[index];
    setResults((r) => [...r, { item: step.item, correct: answer === true }]);
    setAnswer(undefined);
    setIndex((i) => i + 1);
  }

  if (run && index < run.steps.length) {
    const step = run.steps[index];
    const last = index === run.steps.length - 1;
    return (
      <div className={styles.session}>
        <div className={styles.qcard}>
          <div className={styles.qmeta}>
            <span>{CATEGORY_LABEL[step.item.category]}</span>
            <span>
              {index + 1} of {run.steps.length}
            </span>
          </div>
          <p className={styles.label}>{MODE_TITLE[step.question.mode]}</p>
          <QuestionView key={`${index}-${step.item.id}`} step={step} onAnswer={(c) => setAnswer(c)} answered={answer !== undefined} />
          {answer !== undefined && (
            <>
              <Reveal step={step} correct={answer} />
              {answer === null ? (
                <div className={styles.actions} style={{ marginTop: 12 }}>
                  <Button variant="primary" onClick={() => setAnswer(true)}>
                    Got it
                  </Button>
                  <Button onClick={() => setAnswer(false)}>Missed it</Button>
                </div>
              ) : (
                <div className={styles.actions} style={{ marginTop: 12 }}>
                  <Button variant="primary" onClick={next}>
                    {last ? "See results" : "Next"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  if (run) {
    const missed = results.filter((r) => !r.correct).map((r) => r.item);
    const correct = results.length - missed.length;
    const add = (it: VocabItem) => addToDeck(it.id, it.source === "bank" ? "bank" : "mine");
    return (
      <div className={styles.session}>
        <div className={styles.summary}>
          <p>
            {correct} correct of {results.length}
          </p>
          {run.skipped > 0 && <span className={styles.muted}>{run.skipped} skipped: no exercise of the chosen types fits them</span>}
        </div>
        {missed.length > 0 && (
          <>
            <p className={styles.label}>Missed</p>
            <ul className={styles.entries}>
              {missed.map((it) => (
                <li key={it.id} className={styles.entry}>
                  <Link href={itemHref(it.id)} className={styles.entryText}>
                    <span className={styles.entryTerm}>{it.term}</span>
                    <span className={styles.entryEs} lang="es">
                      {it.translation}
                    </span>
                  </Link>
                  {deckIds.has(it.id) ? (
                    <span className={`${styles.badge} ${styles.inDeck}`}>In your deck ✓</span>
                  ) : (
                    <button type="button" className={styles.linkButton} onClick={() => void add(it)}>
                      Add
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className={styles.actions} style={{ marginTop: 16 }}>
          {missed.length > 0 && (
            <Button
              variant="primary"
              disabled={missed.every((it) => deckIds.has(it.id))}
              onClick={async () => {
                for (const it of missed) if (!deckIds.has(it.id)) await add(it);
              }}
            >
              Add all missed to my deck
            </Button>
          )}
          {missed.length > 0 && <Button onClick={() => start(buildPractice(missed, { ...f, count: 50 }, items, rng))}>Practise missed again</Button>}
          <Button onClick={() => setRun(null)}>New session</Button>
        </div>
      </div>
    );
  }

  const showVerb = f.categories.length === 0 || f.categories.includes("phrasal-verb");
  const showArea = f.categories.includes("legal");
  const verbOptions = f.verb && !facets.verbs.some(([v]) => v === f.verb) ? [...facets.verbs, [f.verb, 0] as [string, number]] : facets.verbs;
  const particleOptions =
    f.particle && !facets.particles.some(([p]) => p === f.particle) ? [...facets.particles, [f.particle, 0] as [string, number]] : facets.particles;
  const problem = !ready
    ? null
    : matched.length === 0
      ? `No entries match. Try clearing ${lastChanged ? FILTER_LABEL[lastChanged] : "the filters"}.`
      : f.modes.length === 0
        ? "Choose at least one exercise type."
        : fitting === 0
          ? "No exercise of the chosen types fits these entries."
          : null;

  return (
    <div className={styles.practice}>
      <Chips label="Type" options={VOCAB_CATEGORIES.map((c) => [c, CATEGORY_LABEL[c]])} value={f.categories} onToggle={(c) => set("categories", toggle(f.categories, c))} />
      <Chips label="Topic" options={TOPICS.map((t) => [t, TOPIC_LABEL[t]])} value={f.topics} onToggle={(t) => set("topics", toggle(f.topics, t))} />
      <Chips label="Level" options={VOCAB_LEVELS.map((l) => [l, l])} value={f.levels} onToggle={(l) => set("levels", toggle(f.levels, l))} />

      <div className={styles.filterRow}>
        {showVerb && (
          <label className={styles.field}>
            Verb
            <select value={f.verb ?? ""} onChange={(e) => set("verb", e.target.value || null)}>
              <option value="">Any verb</option>
              {verbOptions.map(([v, n]) => (
                <option key={v} value={v}>
                  {v} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
        {showVerb && (
          <label className={styles.field}>
            Particle
            <select value={f.particle ?? ""} onChange={(e) => set("particle", e.target.value || null)}>
              <option value="">Any particle</option>
              {particleOptions.map(([p, n]) => (
                <option key={p} value={p}>
                  {p} ({n})
                </option>
              ))}
            </select>
          </label>
        )}
        {showArea && (
          <label className={styles.field}>
            Legal area
            <select value={f.area ?? ""} onChange={(e) => set("area", (e.target.value || null) as LegalArea | null)}>
              <option value="">Any area</option>
              {LEGAL_AREAS.map((a) => (
                <option key={a} value={a}>
                  {LEGAL_AREA_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={styles.field}>
          Search
          <input type="search" value={f.search} onChange={(e) => set("search", e.target.value)} autoComplete="off" />
        </label>
      </div>

      <div className={styles.filterRow}>
        <div role="radiogroup" aria-label="Deck" className={styles.levels}>
          {DECK_OPTIONS.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={f.deck === o.value} onClick={() => set("deck", o.value)}>
              {o.label}
            </button>
          ))}
        </div>
        <label className={styles.check}>
          <input type="checkbox" checked={f.includeOwn} onChange={(e) => set("includeOwn", e.target.checked)} /> Include my own words
        </label>
      </div>

      <fieldset className={styles.modes}>
        <legend>
          Exercise types{" "}
          <button type="button" className={styles.linkButton} onClick={() => set("modes", ALL_MODES)}>
            All
          </button>{" "}
          <button type="button" className={styles.linkButton} onClick={() => set("modes", [])}>
            None
          </button>
        </legend>
        {MODE_GROUPS.map((g) => (
          <div key={g.label} className={styles.modeGroup}>
            <span className={styles.label}>{g.label}</span>
            {g.modes.map((m) => (
              <label key={m.mode} className={styles.check}>
                <input type="checkbox" checked={f.modes.includes(m.mode)} onChange={() => set("modes", toggle(f.modes, m.mode))} /> {m.label}
              </label>
            ))}
          </div>
        ))}
      </fieldset>

      <div className={styles.toolbar}>
        <span data-testid="match-count" className={styles.matchCount}>
          {matched.length} {matched.length === 1 ? "entry matches" : "entries match"}
        </span>
        <label className={styles.field}>
          Questions
          <select value={f.count} onChange={(e) => set("count", Number(e.target.value) as PracticeFilters["count"])}>
            {PRACTICE_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n === 50 ? "All (max 50)" : n}
              </option>
            ))}
          </select>
        </label>
        <Button variant="primary" disabled={!ready || problem !== null} onClick={() => void begin()}>
          Start
        </Button>
        <Button
          onClick={() => {
            setF((prev) => ({ ...prev, categories: [], topics: [], levels: [], verb: null, particle: null, area: null, deck: "any", search: "", includeOwn: false, ids: [] }));
            setLastChanged(null);
          }}
        >
          Reset filters
        </Button>
      </div>
      {problem && <p className={styles.muted}>{problem}</p>}
      {f.ids.length > 0 && <p className={styles.muted}>Practising the {matched.length} words from your note. The filters above don&apos;t apply; Reset filters goes back to the whole bank.</p>}
    </div>
  );
}

function Chips<T extends string>({ label, options, value, onToggle }: { label: string; options: [T, string][]; value: T[]; onToggle: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className={styles.chips}>
      <span className={styles.label}>{label}</span>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value.includes(v)} onClick={() => onToggle(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}
