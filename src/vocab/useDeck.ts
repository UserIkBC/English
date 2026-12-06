"use client";

import { useEffect, useState } from "react";
import { getDb } from "@/progress/db";
import { getDeck, VOCAB_CHANGED, type CustomWord, type DeckCard } from "./deck";

/** Active deck cards and the user's own words, refreshed whenever the deck changes. */
export function useDeck(): { deck: DeckCard[]; custom: CustomWord[]; ready: boolean } {
  const [state, setState] = useState<{ deck: DeckCard[]; custom: CustomWord[]; ready: boolean }>({ deck: [], custom: [], ready: false });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const db = await getDb();
        const [deck, custom] = await Promise.all([getDeck(), db ? db.vocabCustom.toArray() : Promise.resolve([])]);
        if (alive) setState({ deck, custom, ready: true });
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
