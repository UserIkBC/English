import type { Level } from "@/content/schema/reading";

type Pickable = { id: string; level: Level; reserved?: boolean };
import type { Attempt } from "@/progress/attempts";

/**
 * Elige el siguiente ítem de práctica.
 * Orden: no vistos (al azar) → si todos vistos, peor último resultado y, a igualdad, el más antiguo.
 * Los ítems reservados para simulacros nunca se ofrecen.
 */
export function pickNext<T extends Pickable>(
  items: T[],
  attempts: Attempt[],
  opts: { level?: Level; excludeId?: string },
): { item: T | null; cycled: boolean } {
  const pool = items.filter((i) => !i.reserved && (!opts.level || i.level === opts.level));
  if (pool.length === 0) return { item: null, cycled: false };

  const candidates = pool.length > 1 && opts.excludeId ? pool.filter((i) => i.id !== opts.excludeId) : pool;

  const last = new Map<string, Attempt>();
  for (const a of attempts) {
    const prev = last.get(a.itemId);
    if (!prev || a.at >= prev.at) last.set(a.itemId, a);
  }

  const unseen = candidates.filter((i) => !last.has(i.id));
  if (unseen.length > 0) return { item: randomOf(unseen), cycled: false };

  const score = (i: T) => {
    const a = last.get(i.id)!;
    return { ratio: a.total ? a.correct / a.total : 0, at: a.at };
  };
  const sorted = [...candidates].sort((x, y) => {
    const sx = score(x);
    const sy = score(y);
    return sx.ratio - sy.ratio || sx.at - sy.at;
  });
  const best = score(sorted[0]);
  const tied = sorted.filter((i) => {
    const s = score(i);
    return s.ratio === best.ratio && s.at === best.at;
  });
  return { item: randomOf(tied), cycled: true };
}

function randomOf<T>(arr: T[]): T {
  return arr[Math.min(arr.length - 1, Math.floor(Math.random() * arr.length))];
}
