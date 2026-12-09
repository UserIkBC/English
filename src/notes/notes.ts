import { getDb, newUid } from "@/progress/db";
import { rowSender, syncRows, type SendRowsFn } from "@/progress/rowSync";
import { NOTE_LIMITS, noteRowSchema } from "@/server/syncSchema";

export type NoteLink = { kind: "word" | "story" | "exercise" | "writing" | "speaking"; href: string; label: string };

/** A personal note. Deleted notes stay as tombstones (empty, with deletedAt) so the deletion syncs. */
export type Note = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  link: NoteLink | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export const NOTES_CHANGED = "english:notes-changed";
const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NOTES_CHANGED));
};

/** "Grammar, #essay ,grammar" → ["grammar", "essay"]. */
export function parseTags(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.split(",")) {
    const t = raw.trim().replace(/^#+/, "").trim().toLowerCase().slice(0, NOTE_LIMITS.tag);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, NOTE_LIMITS.tags);
}

const clip = (n: Pick<Note, "title" | "body">) => ({ title: n.title.slice(0, NOTE_LIMITS.title), body: n.body.slice(0, NOTE_LIMITS.body) });

export async function createNote(
  n: { title: string; body: string; tags?: string[]; link?: NoteLink | null },
  now = Date.now(),
): Promise<Note> {
  const note: Note = { id: `n-${newUid()}`, ...clip(n), tags: n.tags ?? [], link: n.link ?? null, createdAt: now, updatedAt: now, deletedAt: null };
  const db = await getDb();
  if (!db) throw new Error("This browser can't save data.");
  await db.notes.put(note);
  changed();
  return note;
}

export async function updateNote(id: string, patch: Partial<Pick<Note, "title" | "body" | "tags">>, now = Date.now()): Promise<void> {
  const db = await getDb();
  const n = await db?.notes.get(id);
  if (!db || !n || n.deletedAt !== null) return;
  const next = { ...n, ...patch };
  await db.notes.put({ ...next, ...clip(next), updatedAt: now });
  changed();
}

export async function deleteNote(id: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  const n = await db?.notes.get(id);
  if (!db || !n) return;
  await db.notes.put({ ...n, title: "", body: "", tags: [], link: null, deletedAt: now, updatedAt: now });
  changed();
}

/** Live notes, most recently changed first. */
export async function getNotes(): Promise<Note[]> {
  const db = await getDb();
  if (!db) return [];
  return (await db.notes.toArray()).filter((n) => n.deletedAt === null).sort((a, b) => b.updatedAt - a.updatedAt);
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Notes whose title, text or tags contain the query (case and accents ignored), optionally only with `tag`. */
export function searchNotes(notes: Note[], query: string, tag: string | null): Note[] {
  const q = fold(query.trim());
  return notes.filter((n) => (!tag || n.tags.includes(tag)) && (!q || fold(`${n.title}\n${n.body}\n${n.tags.join(" ")}`).includes(q)));
}

export function allTags(notes: Note[]): string[] {
  return [...new Set(notes.flatMap((n) => n.tags))].sort();
}

export async function syncNotes(send: SendRowsFn<Note>): Promise<{ ok: boolean }> {
  const db = await getDb();
  if (!db) return { ok: false };
  const r = await syncRows({
    key: "notes-sync",
    local: await db.notes.toArray(),
    idOf: (n) => n.id,
    send,
    put: async (rows) => {
      await db.notes.bulkPut(rows);
      changed();
    },
    valid: (n) => noteRowSchema.safeParse(n).success,
  });
  return { ok: r.ok };
}

export const sendNotesToServer = rowSender<Note>("/api/sync/notes", "notes");
