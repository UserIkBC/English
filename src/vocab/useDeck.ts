"use client";

import { useEffect, useState } from "react";
import { getDb } from "@/progress/db";
import { getDeck, VOCAB_CHANGED, type CustomWord, type DeckCard } from "./deck";
import { getExtraExamples, type ExtraExample } from "./extraExamples";

type DeckState = { deck: DeckCard[]; custom: CustomWord[]; extras: ExtraExample[]; ready: boolean };

/** Active deck cards, the user's own words and saved AI examples, refreshed whenever the deck changes. */
export function useDeck(): DeckState {
  const [state, setState] = useState<DeckState>({ deck: [], custom: [], extras: [], ready: false });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const db = await getDb();
        const [deck, custom, extras] = await Promise.all([getDeck(), db ? db.vocabCustom.toArray() : Promise.resolve([]), getExtraExamples()]);
        if (alive) setState({ deck, custom, extras, ready: true });
      } catch {
        // Storage unavailable or closed: keep the last state.
        if (alive) setState((s) => ({ ...s, ready: true }));
      }
    };
    void load();
    window.addEventListener(VOCAB_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(VOCAB_CHANGED, load);
    };
  }, []);

  return state;
}
