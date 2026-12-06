/** Historias leídas, guardadas en este dispositivo. */
const KEY = "english:read-stories";
export const STORY_READ = "english:story-read";

export function getReadStories(): Set<string> {
  if (typeof localStorage === "undefined") return new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function markStoryRead(id: string): void {
  if (typeof localStorage === "undefined") return;
  const all = getReadStories();
  all.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...all]));
  } catch {
    return;
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(STORY_READ));
}
