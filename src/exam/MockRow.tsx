"use client";

import { useEffect, useState } from "react";
import { GroupedList } from "@/components/ui/GroupedList";
import { SYNCED } from "@/account/AccountSync";
import { latestMock, type MockResult } from "@/progress/mocks";

/** Fila del simulacro de Reading con la última nota estimada. */
export function MockRow() {
  const [last, setLast] = useState<MockResult | null>(null);
  useEffect(() => {
    const load = () => latestMock().then(setLast).catch(() => setLast(null));
    load();
    window.addEventListener(SYNCED, load);
    return () => window.removeEventListener(SYNCED, load);
  }, []);
  return (
    <GroupedList.Row
      href="/examen/simulacro/reading"
      icon="check"
      label="Simulacro de Reading"
      sub="11 tareas · 40 min · adaptativo hasta C2"
      detail={last ? `Última: ${last.score} · ${last.cefr}` : undefined}
    />
  );
}
