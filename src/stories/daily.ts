/** Número de día local (cambia a medianoche en la zona del usuario). */
function localDay(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Historia del día: estable durante el día, rota cada día y prefiere las no leídas. */
export function pickStoryOfDay<T extends { id: string }>(stories: T[], read: Set<string>, date: Date): T | undefined {
  const unread = stories.filter((s) => !read.has(s.id));
  const pool = unread.length > 0 ? unread : stories;
  if (pool.length === 0) return undefined;
  return pool[localDay(date) % pool.length];
}
