"use client";

import { useEffect, useState } from "react";
import { GroupedList } from "@/components/ui/GroupedList";
import type { ExamItem, ExamType } from "@/content/schema/exam";
import { ATTEMPT_RECORDED, getAttempts } from "@/progress/attempts";
import { CLEAR_AFTER, pendingMistakes, type Mistake } from "./mistakes";
import { PracticeSession } from "./PracticeSession";
import session from "./PracticeSession.module.css";

function useMistakes(): Mistake[] | null {
  const [list, setList] = useState<Mistake[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void getAttempts().then((a) => alive && setList(pendingMistakes(a)));
    load();
    window.addEventListener(ATTEMPT_RECORDED, load);
    return () => {
      alive = false;
      window.removeEventListener(ATTEMPT_RECORDED, load);
    };
  }, []);
  return list;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Task types with exercises you got wrong, and how many are still to get right. */
export function MistakesOverview({ types }: { types: { id: ExamType; name: string; skill: string }[] }) {
  const list = useMistakes();
  if (!list) return <p className={session.muted}>Loading…</p>;
  const rows = types.map((t) => ({ ...t, n: list.filter((m) => m.type === t.id).length })).filter((t) => t.n > 0);
  if (!rows.length) {
    return (
      <p className={session.muted}>
        No mistakes to review. Every exercise you get wrong in Reading and Listening practice appears here until you get it right {CLEAR_AFTER} times in a row.
      </p>
    );
  }
  return (
    <GroupedList>
      {rows.map((t) => (
        <GroupedList.Row
          key={t.id}
          href={`/exam/review/${t.id}`}
          icon={t.skill === "Reading" ? "book" : "mic"}
          label={`${t.skill} · ${t.name}`}
          sub={`${plural(t.n, "exercise", "exercises")} to get right`}
        />
      ))}
    </GroupedList>
  );
}

/** Practice limited to the exercises of one type that still have mistakes. */
export function MistakeReview({ type, items }: { type: ExamType; items: ExamItem[] }) {
  const list = useMistakes();
  // Freeze the set when the page opens, so an exercise you just cleared doesn't vanish mid-session.
  const [ids, setIds] = useState<Set<string> | null>(null);
  if (list && !ids) setIds(new Set(list.filter((m) => m.type === type).map((m) => m.itemId)));
  if (!list || !ids) return <p className={session.muted}>Loading…</p>;
  const left = list.filter((m) => m.type === type && ids.has(m.itemId)).length;
  const chosen = items.filter((i) => ids.has(i.id));
  if (!chosen.length) return <p className={session.muted}>No mistakes left in this task type. Well done!</p>;
  return (
    <>
      <p className={session.muted}>
        {left ? `${plural(left, "exercise", "exercises")} left` : "All cleared"} · each one leaves the list after {CLEAR_AFTER} perfect answers in a row.
      </p>
      <PracticeSession type={type} items={chosen} />
    </>
  );
}
