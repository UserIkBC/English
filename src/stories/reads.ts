/** Historias leídas: se guardan en este dispositivo y, con sesión iniciada, en la cuenta. */
const KEY = "english:read-stories";
export const STORY_READ = "english:story-read";
const STORY_ID = /^s-[a-z0-9-]{1,78}$/;

export function getReadStories(): Set<string> {
  if (typeof localStorage === "undefined") return new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function save(all: Set<string>): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify([...all]));
    return true;
  } catch {
    return false;
  }
}

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(STORY_READ));
}

export function markStoryRead(id: string): void {
  if (typeof localStorage === "undefined") return;
  const all = getReadStories();
  all.add(id);
  if (save(all)) notify();
}

/** Envía las lecturas locales y recibe todas las de la cuenta. */
export type SendReadsFn = (local: string[]) => Promise<string[]>;

/** Sube lo local, baja lo que falte; si algo falla, no toca nada. */
export async function syncReads(send: SendReadsFn): Promise<{ ok: boolean; added: number }> {
  if (typeof localStorage === "undefined") return { ok: false, added: 0 };
  try {
    const all = getReadStories();
    const remote = await send([...all]);
    let added = 0;
    for (const id of remote) {
      if (typeof id === "string" && STORY_ID.test(id) && !all.has(id)) {
        all.add(id);
        added += 1;
      }
    }
    if (added && save(all)) notify();
    return { ok: true, added };
  } catch {
    return { ok: false, added: 0 };
  }
}

export const sendReadsToServer: SendReadsFn = async (local) => {
  const res = await fetch("/api/sync/reads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reads: local }),
  });
  if (!res.ok) throw new Error(`sync reads ${res.status}`);
  return ((await res.json()) as { reads: string[] }).reads;
};
