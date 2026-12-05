"use client";

import { useEffect, useState } from "react";
import { READING_TYPES, type ReadingType } from "@/content/schema/reading";
import { getAttempts, statsByType } from "@/progress/attempts";
import { GroupedList } from "@/components/ui/GroupedList";

type Stats = ReturnType<typeof statsByType>;

/** Lista de los 9 tipos de Reading con nº de ejercicios y % de acierto guardado en el dispositivo. */
export function ReadingTypeList({ counts }: { counts: Record<ReadingType, number> }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    getAttempts().then((a) => setStats(statsByType(a)));
  }, []);

  return (
    <GroupedList>
      {READING_TYPES.map((t) => {
        const s = stats?.[t.id];
        const sub =
          s && s.accuracy !== null
            ? `${s.items} de ${counts[t.id]} hechos · ${s.accuracy}% de acierto`
            : `${counts[t.id]} ejercicios`;
        return <GroupedList.Row key={t.id} href={`/examen/reading/${t.id}`} label={t.nombre} sub={sub} />;
      })}
    </GroupedList>
  );
}
