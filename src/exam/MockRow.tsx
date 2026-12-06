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
      href={`/examen/simulacro/${kind}`}
      icon="check"
      label={`Simulacro de ${c.title}`}
      sub={`${c.sequence.length} tareas · ${c.minutes} min · adaptativo hasta C2`}
      detail={last ? `Última: ${last.score} · ${last.cefr}` : undefined}
    />
  );
}
