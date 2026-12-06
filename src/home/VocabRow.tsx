"use client";

import { useEffect, useState } from "react";
import { GroupedList } from "@/components/ui/GroupedList";
import { countDue } from "@/vocab/deck";
import { useDeck } from "@/vocab/useDeck";

/** Today's vocabulary row: how many words are due now. */
export function VocabRow() {
  const { deck, ready } = useDeck();
  const [due, setDue] = useState<number | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    countDue(Date.now())
      .then((n) => alive && setDue(n))
      .catch(() => alive && setDue(0));
    return () => {
      alive = false;
    };
  }, [ready, deck]);

  const detail = !ready || due === null ? undefined : deck.length === 0 ? "Start your deck" : due === 0 ? "All done" : `${due} due today`;
  return <GroupedList.Row href={due ? "/vocab/review" : "/vocab"} icon="cards" label="Vocabulary review" detail={detail} />;
}
