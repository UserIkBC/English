"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { Button } from "@/components/ui/Button";
import { getSpeakings, SPEAKING_CHANGED } from "@/speaking/attempts";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { getPref, setPref } from "@/vocab/prefs";
import { getWritings, WRITING_CHANGED } from "@/writing/attempts";
import styles from "@/study/study.module.css";
import { checkFix, collectErrors, ERROR_STREAKS_KEY, errorKey, errorSummary, KIND_LABEL, practiceQueue, recordFix, type MyError } from "./myErrors";

const SESSION = 10;

/** The sentence with the wrong words highlighted. */
function Highlighted({ e }: { e: MyError }) {
  const text = e.sentence ?? e.quote;
  const i = text.toLowerCase().indexOf(e.quote.toLowerCase());
  if (i < 0) return <p className={styles.sentence}>{text}</p>;
  return (
    <p className={styles.sentence}>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + e.quote.length)}</mark>
      {text.slice(i + e.quote.length)}
    </p>
  );
}

function Practice({ queue, onAnswer, onClose }: { queue: MyError[]; onAnswer: (e: MyError, right: boolean) => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const [over, setOver] = useState(false);
  const e = queue[i];
  const last = i + 1 >= queue.length;

  if (over) {
    return (
      <section className={styles.card} aria-label="Practice finished">
        <p className={styles.kicker}>Practice finished</p>
        <p className={styles.sentence}>
          {right} of {i + 1} right
        </p>
        <p className={styles.muted}>A mistake leaves the practice when you fix it twice in a row.</p>
        <Button variant="primary" onClick={onClose}>
          Back to your mistakes
        </Button>
      </section>
    );
  }
  const check = () => {
    const ok = checkFix(answer, e.correction);
    setResult(ok);
    if (ok) setRight((n) => n + 1);
    onAnswer(e, ok);
  };
  return (
    <section className={styles.card} aria-label="Fix your mistake">
      <p className={styles.kicker}>
        Mistake {i + 1} of {queue.length} · from your {e.source === "writing" ? "writing" : "speaking"}
      </p>
      <Highlighted e={e} />
      <label className={styles.field}>
        Correct version of the highlighted words
        <input
          value={answer}
          disabled={result !== null}
          autoComplete="off"
          spellCheck={false}
          onChange={(x) => setAnswer(x.target.value)}
          onKeyDown={(x) => {
            if (x.key === "Enter" && result === null && answer.trim()) check();
          }}
        />
      </label>
      {result !== null && (
        <div role="status" className={styles.feedback}>
          {result ? (
            <p className={styles.ok}>Right: {e.correction}</p>
          ) : (
            <p className={styles.bad}>
              Not quite. The correction is <strong>{e.correction}</strong>
            </p>
          )}
          <p className={styles.why}>{e.explanation}</p>
        </div>
      )}
      <div className={styles.row}>
        {result === null ? (
          <Button variant="primary" disabled={!answer.trim()} onClick={check}>
            Check
          </Button>
        ) : last ? (
          <Button variant="primary" onClick={() => setOver(true)}>
            Finish
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => {
              setI(i + 1);
              setAnswer("");
              setResult(null);
            }}
          >
            Next
          </Button>
        )}
        {result === null && <Button onClick={onClose}>Stop</Button>}
      </div>
    </section>
  );
}

/** Your mistakes from AI-marked writings and speaking answers: how often you make each one, and practice with your own sentences. */
export function MyErrorsView() {
  const [errors, setErrors] = useState<MyError[] | null>(null);
  const [streaks, setStreaks] = useState<Record<string, number>>({});
  const [session, setSession] = useState<MyError[] | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      void Promise.all([getWritings(), getSpeakings(), getPref<Record<string, number>>(ERROR_STREAKS_KEY)]).then(([w, s, st]) => {
        if (!alive) return;
        setErrors(collectErrors(w, s));
        setStreaks(st && typeof st === "object" ? st : {});
      });
    load();
    const events = [SYNCED, WRITING_CHANGED, SPEAKING_CHANGED, VOCAB_CHANGED];
    for (const e of events) window.addEventListener(e, load);
    return () => {
      alive = false;
      for (const e of events) window.removeEventListener(e, load);
    };
  }, []);

  if (errors === null) return <p className={styles.muted}>Loading your mistakes…</p>;
  if (errors.length === 0) {
    return (
      <section className={styles.card}>
        <p>No marked writings or speaking answers yet. When the AI marks your work, every mistake it finds is collected here.</p>
        <div className={styles.row}>
          <Link href="/exam/writing">Write an email or essay</Link>
          <Link href="/exam/speaking">Record a speaking answer</Link>
        </div>
      </section>
    );
  }

  const answer = (e: MyError, right: boolean) => {
    const next = recordFix(streaks, errorKey(e.quote, e.correction), right);
    setStreaks(next);
    void setPref(ERROR_STREAKS_KEY, next);
  };
  if (session) return <Practice queue={session} onAnswer={answer} onClose={() => setSession(null)} />;

  const summary = errorSummary(errors);
  const queue = practiceQueue(errors, streaks);
  const groups = summary.byKind.map(({ kind }) => ({ kind, items: errors.filter((e) => e.kind === kind) }));

  return (
    <div>
      <section className={styles.card} aria-label="Summary">
        <p className={styles.kicker}>{errors.length} mistakes found in your marked work</p>
        <ul className={styles.chips}>
          {summary.byKind.map((k) => (
            <li key={k.kind}>
              {KIND_LABEL[k.kind]}
              <strong>{k.count}</strong>
            </li>
          ))}
        </ul>
        <div className={styles.row}>
          {queue.length > 0 ? (
            <Button variant="primary" onClick={() => setSession(queue.slice(0, SESSION))}>
              Practise your mistakes ({Math.min(queue.length, SESSION)})
            </Button>
          ) : (
            <p className={styles.ok}>You have fixed every mistake twice in a row. New ones will appear here.</p>
          )}
          <Link href="/grammar">Grammar lessons</Link>
        </div>
      </section>

      {summary.repeated.length > 0 && (
        <section className={styles.card} aria-label="Mistakes you repeat">
          <h2 className={styles.h2}>Mistakes you repeat</h2>
          <ul className={styles.list}>
            {summary.repeated.map((r) => (
              <li key={r.key}>
                <span className={styles.wrong}>{r.quote}</span> → <span className={styles.right}>{r.correction}</span>
                <span className={styles.count}>{r.count} times</span>
                <p className={styles.why}>{r.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.card} aria-label="All your mistakes">
        <h2 className={styles.h2}>All your mistakes</h2>
        {groups.map((g) => (
          <details key={g.kind} className={styles.group}>
            <summary>
              {KIND_LABEL[g.kind]} ({g.items.length})
            </summary>
            <ul className={styles.list}>
              {g.items.map((e) => (
                <li key={e.id}>
                  <span className={styles.wrong}>{e.quote}</span> → <span className={styles.right}>{e.correction || "(remove)"}</span>
                  {(streaks[errorKey(e.quote, e.correction)] ?? 0) >= 2 && <span className={styles.count}>fixed</span>}
                  {e.sentence && <p className={styles.why}>“{e.sentence}”</p>}
                  <p className={styles.why}>{e.explanation}</p>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
    </div>
  );
}
