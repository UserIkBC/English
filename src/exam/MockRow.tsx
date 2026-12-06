"use client";

import { useEffect, useState } from "react";
import { GroupedList } from "@/components/ui/GroupedList";
import { SYNCED } from "@/account/AccountSync";
import { latestMock, type MockKind, type MockResult } from "@/progress/mocks";
import { MOCKS } from "./mock";

/** Fila de un simulacro (Reading o Listening) con su última nota estimada. */
export function MockRow({ kind = "reading" }: { kind?: MockKind }) {
  const [last, setLast] = useState<MockResult | null>(null);
  const c = MOCKS[kind];
  useEffect(() => {
    const load = () => latestMock(kind).then(setLast).catch(() => setLast(null));
    load();
    window.addEventListener(SYNCED, load);
    return () => window.removeEventListener(SYNCED, load);
  }, [kind]);
  return (
    <GroupedList.Row
      href={`/exam/mock/${kind}`}
      icon="check"
      label={`${c.title} mock exam`}
      sub={`${c.sequence.length} tasks · ${c.minutes} min · adaptive up to C2`}
      detail={last ? `Last: ${last.score} · ${last.cefr}` : undefined}
    />
  );
}
