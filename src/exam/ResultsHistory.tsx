"use client";

import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { Button } from "@/components/ui/Button";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { READING_TYPES } from "@/content/schema/reading";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { WRITING_PARTS } from "@/content/schema/writing";
import { ATTEMPT_RECORDED, getAttempts, type Attempt } from "@/progress/attempts";
import { getMocks, MOCK_RECORDED, type MockResult } from "@/progress/mocks";
import { removeResults, type RemovedKind } from "@/progress/removed";
import { getSpeakings, SPEAKING_CHANGED, type SpeakingAttempt } from "@/speaking/attempts";
import { getWritings, WRITING_CHANGED, type WritingAttempt } from "@/writing/attempts";
import styles from "./resultsHistory.module.css";

type HistorySkill = "Reading" | "Listening" | "Writing" | "Speaking";
export type ResultRow = { key: string; kind: RemovedKind; uid: string; skill: HistorySkill; title: string; score: string; at: number };

const SKILLS: HistorySkill[] = ["Reading", "Listening", "Writing", "Speaking"];
const scale = (r: { overall: { scale: number; cefr: string } } | null) => (r ? `${r.overall.scale} · ${r.overall.cefr}` : "not marked");

/** Every saved result, newest first, in one list. */
export function resultRows(attempts: Attempt[], mocks: MockResult[], writings: WritingAttempt[], speakings: SpeakingAttempt[]): ResultRow[] {
  const rows: ResultRow[] = [];
  for (const a of attempts) {
    const reading = READING_TYPES.find((t) => t.id === a.type);
    const name = reading?.name ?? LISTENING_TYPES.find((t) => t.id === a.type)?.name ?? a.type;
    const uid = a.uid ?? `local:${a.id}`;
    rows.push({ key: `attempt:${uid}`, kind: "attempt", uid, skill: reading ? "Reading" : "Listening", title: `Practice · ${name}`, score: `${a.correct}/${a.total}`, at: a.at });
  }
  for (const m of mocks) {
    rows.push({ key: `mock:${m.uid}`, kind: "mock", uid: m.uid, skill: m.kind === "reading" ? "Reading" : "Listening", title: "Mock exam", score: `${m.score} · ${m.cefr}`, at: m.at });
  }
  for (const w of writings) {
    rows.push({ key: `writing:${w.uid}`, kind: "writing", uid: w.uid, skill: "Writing", title: WRITING_PARTS[w.part - 1].label, score: scale(w.result), at: w.at });
  }
  for (const s of speakings) {
    const label = SPEAKING_PARTS.find((p) => p.id === s.part)?.label ?? s.part;
    rows.push({ key: `speaking:${s.uid}`, kind: "speaking", uid: s.uid, skill: "Speaking", title: label, score: scale(s.result), at: s.at });
  }
  return rows.sort((a, b) => b.at - a.at);
}

const date = (ms: number) => new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Lets you delete results (tests, accidental runs) so they no longer count in your progress or estimated score. */
export function ResultsHistory() {
  const [rows, setRows] = useState<ResultRow[] | null>(null);
  const [skill, setSkill] = useState<HistorySkill | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      void Promise.all([getAttempts(), getMocks(), getWritings(), getSpeakings()]).then(([a, m, w, s]) => {
        if (alive) setRows(resultRows(a, m, w, s));
      });
    load();
    const events = [SYNCED, ATTEMPT_RECORDED, MOCK_RECORDED, WRITING_CHANGED, SPEAKING_CHANGED];
    for (const e of events) window.addEventListener(e, load);
    return () => {
      alive = false;
      for (const e of events) window.removeEventListener(e, load);
    };
  }, []);

  const shown = (rows ?? []).filter((r) => !skill || r.skill === skill);
  const chosen = (rows ?? []).filter((r) => picked.has(r.key));
  const toggle = (key: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  const remove = async () => {
    setBusy(true);
    await removeResults(chosen.map((r) => ({ kind: r.kind, uid: r.uid })));
    const gone = new Set(chosen.map((r) => r.key));
    setRows((rs) => (rs ?? []).filter((r) => !gone.has(r.key)));
    setPicked(new Set());
    setConfirming(false);
    setBusy(false);
  };

  return (
    <section className={styles.box} aria-label="Your results">
      <h2 className={styles.h2}>Your results</h2>
      <p className={styles.muted}>Delete results that don&apos;t show your real level (tests, interrupted tries). They leave your progress and estimated score on every device.</p>
      <div className={styles.filters} role="group" aria-label="Filter by skill">
        <Button aria-pressed={skill === null} onClick={() => setSkill(null)}>
          All
        </Button>
        {SKILLS.map((s) => (
          <Button key={s} aria-pressed={skill === s} onClick={() => setSkill(s)}>
            {s}
          </Button>
        ))}
      </div>
      {rows === null ? (
        <p className={styles.muted}>Loading…</p>
      ) : shown.length === 0 ? (
        <p className={styles.muted}>No results here yet.</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((r) => (
            <li key={r.key}>
              <label className={styles.row}>
                <input type="checkbox" checked={picked.has(r.key)} onChange={() => toggle(r.key)} aria-label={`${r.skill} · ${r.title} · ${r.score} · ${date(r.at)}`} />
                <span className={styles.skill}>{r.skill}</span>
                <span className={styles.title}>{r.title}</span>
                <span className={styles.score}>{r.score}</span>
                <span className={styles.date}>{date(r.at)}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {chosen.length > 0 && !confirming && (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => setConfirming(true)}>
            Delete selected ({chosen.length})
          </Button>
          <Button onClick={() => setPicked(new Set())}>Clear selection</Button>
        </div>
      )}
      {confirming && (
        <div role="alertdialog" aria-label="Delete results" className={styles.confirm}>
          <p>
            Delete {chosen.length} result{chosen.length === 1 ? "" : "s"}? They will no longer count in your progress or estimated score, here or in your account. This
            can&apos;t be undone.
          </p>
          <div className={styles.actions}>
            <Button variant="primary" disabled={busy} onClick={() => void remove()}>
              Delete
            </Button>
            <Button onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </section>
  );
}
