"use client";

import { Button } from "@/components/ui/Button";
import { addToDeck, removeFromDeck } from "./deck";
import { useDeck } from "./useDeck";

/** "Add to vocabulary" / "Remove from vocabulary" for one item. */
export function AddButton({ itemId, origin = "bank" }: { itemId: string; origin?: string }) {
  const { deck, ready } = useDeck();
  const inDeck = deck.some((c) => c.itemId === itemId);
  if (!ready) return null;
  return inDeck ? (
    <Button onClick={() => void removeFromDeck(itemId)}>Remove from vocabulary</Button>
  ) : (
    <Button variant="primary" onClick={() => void addToDeck(itemId, origin)}>
      Add to vocabulary
    </Button>
  );
}
