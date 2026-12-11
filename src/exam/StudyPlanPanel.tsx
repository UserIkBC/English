"use client";

import { getGrammarLessons } from "@/content/grammar";
import { getTemplates } from "@/content/templates";
import { TEMPLATE_PRACTISED_KEY, TEMPLATE_SCORES_KEY } from "@/templates/recall";
import { GRAMMAR_SCORES_KEY } from "@/grammar/GrammarPractice";
import { collectErrors, ERROR_STREAKS_KEY, practiceQueue } from "./myErrors";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { ATTEMPT_RECORDED, getAttempts } from "@/progress/attempts";
import { getMocks, MOCK_RECORDED } from "@/progress/mocks";
import { countDue, VOCAB_CHANGED } from "@/vocab/deck";
import { getPref, setPref } from "@/vocab/prefs";
import { getWritings, WRITING_CHANGED } from "@/writing/attempts";
import { getSpeakings, SPEAKING_CHANGED } from "@/speaking/attempts";
import { pendingMistakes } from "./mistakes";
import { examProgress } from "./progress";
import { EXAM_DATE_KEY, isIsoDate, studyPlan, type StudyPlan, type StudyTools } from "./studyPlan";
import styles from "./studyPlan.module.css";

const DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
/** Today as YYYY-MM-DD in Madrid. */
export const todayIso = (now = Date.now()) => DAY_FMT.format(new Date(now));

const doneKey = (day: string) => `english:plan-done:${day}`;
function readDone(day: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(doneKey(day)) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

type Loaded = { plan: StudyPlan; date: string | null; today: string };

async function loadPlan(): Promise<Loaded> {
  const today = todayIso();
  const [stored, attempts, mocks, writings, speakings, due, streaks, grammarScores, templateScores, practised] = await Promise.all([
    getPref<unknown>(EXAM_DATE_KEY),
    getAttempts(),
    getMocks(),
    getWritings(),
    getSpeakings(),
    countDue(Date.now()),
    getPref<Record<string, number>>(ERROR_STREAKS_KEY),
    getPref<Record<string, number>>(GRAMMAR_SCORES_KEY),
    getPref<Record<string, number>>(TEMPLATE_SCORES_KEY),
    getPref<Record<string, number>>(TEMPLATE_PRACTISED_KEY),
  ]);
  const study: StudyTools = {
    errorsToFix: practiceQueue(collectErrors(writings, speakings), streaks ?? {}).length,
    grammar: getGrammarLessons().map((l) => ({ id: l.id, title: l.title, best: grammarScores?.[l.id] ?? null })),
    templates: getTemplates()
      .filter((t) => t.set === "master")
      .map((t) => ({ id: t.id, title: t.title, best: templateScores?.[t.id] ?? null, last: practised?.[t.id] ?? null })),
  };
  const date = isIsoDate(stored) ? stored : null;
  const plan = studyPlan({ examDate: date, today, progress: examProgress(attempts, mocks, writings, speakings), mistakes: pendingMistakes(attempts).length, due, study });
  return { plan, date, today };
}

/** Today's study plan, worked out from the exam date and your results. `compact` is the home-page version. */
export function StudyPlanPanel({ compact = false }: { compact?: boolean }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      void loadPlan().then((d) => {
        if (!alive) return;
        setData(d);
        setDone(readDone(d.today));
      });
    load();
    const events = [SYNCED, ATTEMPT_RECORDED, MOCK_RECORDED, WRITING_CHANGED, VOCAB_CHANGED, SPEAKING_CHANGED];
    for (const e of events) window.addEventListener(e, load);
    return () => {
      alive = false;
      for (const e of events) window.removeEventListener(e, load);
    };
  }, []);

  if (!data) return <p className={styles.muted}>Loading your plan…</p>;
  const { plan, date, today } = data;

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    try {
      localStorage.setItem(doneKey(today), JSON.stringify(next));
    } catch {}
  };
  const minutes = plan.tasks.reduce((n, t) => n + t.minutes, 0);
  const finished = plan.tasks.filter((t) => done.includes(t.id)).length;

  return (
    <section className={styles.card} aria-label="Today's plan">
      <div className={styles.head}>
        <div>
          <p className={styles.kicker}>Today&apos;s plan</p>
          <p className={styles.days}>
            {plan.daysLeft === null ? "No exam date yet" : plan.daysLeft > 1 ? `${plan.daysLeft} days to your exam` : plan.daysLeft === 1 ? "Your exam is tomorrow" : plan.daysLeft === 0 ? "Exam day" : "Exam date passed"}
          </p>
        </div>
        {!compact && (
          <label className={styles.date}>
            Exam date
            <input type="date" value={date ?? ""} min={today} onChange={(e) => void setPref(EXAM_DATE_KEY, e.target.value || null)} />
          </label>
        )}
      </div>
      <p className={styles.muted}>{plan.headline}</p>
      {plan.tasks.length > 0 && (
        <>
          <ul className={styles.tasks}>
            {plan.tasks.map((t) => (
              <li key={t.id} className={done.includes(t.id) ? styles.done : undefined}>
                <input type="checkbox" checked={done.includes(t.id)} onChange={() => toggle(t.id)} aria-label={`Done: ${t.label}`} />
                <div>
                  <Link href={t.href}>{t.label}</Link>
                  {!compact && <p className={styles.detail}>{t.detail}</p>}
                </div>
                <span className={styles.min}>{t.minutes} min</span>
              </li>
            ))}
          </ul>
          <p className={styles.muted}>
            {finished === plan.tasks.length ? "All done for today. Great work!" : `${finished} of ${plan.tasks.length} done · about ${minutes} minutes in total`}
          </p>
        </>
      )}
      {compact && (
        <Link className={styles.more} href="/exam/plan">
          {date ? "See the plan" : "Set your exam date"}
        </Link>
      )}
    </section>
  );
}
