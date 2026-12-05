function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Días locales consecutivos con actividad que terminan hoy o ayer. */
export function currentStreak(times: number[], now: Date): number {
  const days = new Set(times.map((t) => dayKey(new Date(t))));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Ejercicios distintos hechos y % de aciertos sobre todas las partes. */
export function readingSummary(
  attempts: { itemId: string; correct: number; total: number }[],
): { done: number; accuracy: number | null } {
  const done = new Set(attempts.map((a) => a.itemId)).size;
  const total = attempts.reduce((s, a) => s + a.total, 0);
  const correct = attempts.reduce((s, a) => s + a.correct, 0);
  return { done, accuracy: total ? Math.round((correct / total) * 100) : null };
}
