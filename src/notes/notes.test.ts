import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { syncNotesBodySchema } from "@/server/syncSchema";
import { allTags, createNote, deleteNote, getNotes, parseTags, searchNotes, syncNotes, updateNote, type Note } from "./notes";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("notes", () => {
  it("creates, updates and lists notes, newest change first", async () => {
    const a = await createNote({ title: "Phrasal verbs", body: "put up with = tolerate", tags: ["grammar"] }, 1);
    await createNote({ title: "Essay plan", body: "intro, 2 views, conclusion" }, 2);
    await updateNote(a.id, { body: "put up with = tolerate\nrun out of" }, 3);
    const notes = await getNotes();
    expect(notes.map((n) => n.title)).toEqual(["Phrasal verbs", "Essay plan"]);
    expect(notes[0]).toMatchObject({ body: "put up with = tolerate\nrun out of", tags: ["grammar"], createdAt: 1, updatedAt: 3, deletedAt: null, link: null });
  });

  it("deleting keeps a tombstone that syncs but is not listed", async () => {
    const a = await createNote({ title: "Gone", body: "" }, 1);
    await deleteNote(a.id, 5);
    expect(await getNotes()).toEqual([]);
    const sent: Note[][] = [];
    await syncNotes(async (rows) => {
      sent.push(rows);
      return { rows: [], cursor: 1 };
    });
    expect(sent[0]).toHaveLength(1);
    expect(sent[0][0]).toMatchObject({ id: a.id, deletedAt: 5, body: "" });
    expect(syncNotesBodySchema.safeParse({ notes: sent[0], since: 0 }).success).toBe(true);
  });

  it("a note can be linked to a word, story or exercise", async () => {
    const n = await createNote({ title: "rather", body: "", link: { kind: "word", href: "/vocab/item/x", label: "rather" } }, 1);
    expect((await getNotes())[0].link).toEqual(n.link);
  });

  it("sync takes newer notes from the account and keeps newer local ones", async () => {
    const local = await createNote({ title: "Mine", body: "local" }, 10);
    const remote: Note = { ...local, body: "old", updatedAt: 5 };
    const other: Note = { id: "n-remote-1234", title: "From laptop", body: "", tags: [], link: null, createdAt: 3, updatedAt: 3, deletedAt: null };
    await syncNotes(async () => ({ rows: [remote, other], cursor: 9 }));
    const notes = await getNotes();
    expect(notes.find((n) => n.id === local.id)!.body).toBe("local");
    expect(notes.find((n) => n.id === other.id)).toBeTruthy();
  });

  it("parseTags: lower case, no #, no duplicates, at most 10", () => {
    expect(parseTags(" Grammar, #essay ,grammar,,  linking words ")).toEqual(["grammar", "essay", "linking words"]);
    expect(parseTags(Array.from({ length: 15 }, (_, i) => `t${i}`).join(","))).toHaveLength(10);
  });

  it("search matches title, body and tags, ignoring case and accents; a tag filters", () => {
    const n = (title: string, body: string, tags: string[]): Note => ({ id: title, title, body, tags, link: null, createdAt: 1, updatedAt: 1, deletedAt: null });
    const notes = [n("Café vocabulary", "barista", ["food"]), n("Essay", "linking words", ["writing"]), n("Listening", "numbers", ["exam", "writing"])];
    expect(searchNotes(notes, "cafe", null).map((x) => x.title)).toEqual(["Café vocabulary"]);
    expect(searchNotes(notes, "LINKING", null).map((x) => x.title)).toEqual(["Essay"]);
    expect(searchNotes(notes, "exam", null).map((x) => x.title)).toEqual(["Listening"]);
    expect(searchNotes(notes, "", "writing").map((x) => x.title)).toEqual(["Essay", "Listening"]);
    expect(allTags(notes)).toEqual(["exam", "food", "writing"]);
  });
});

describe("words in a note", () => {
  it("adds a new word as one of your own words, in the deck and linked to the note", async () => {
    const { addWordToNote } = await import("./notes");
    const { getDeck } = await import("@/vocab/deck");
    const n = await createNote({ title: "Week 3", body: "" }, 1);
    const r = await addWordToNote(n.id, { term: "to come in for criticism", translation: "recibir críticas" }, 2);
    expect(r.ok).toBe(true);
    const [note] = await getNotes();
    expect(note.words).toHaveLength(1);
    expect(note.words![0]).toMatch(/^mine:/);
    expect((await getDeck()).map((c) => c.itemId)).toContain(note.words![0]);
  });

  it("uses the bank entry when the word is already in the bank, and never adds it twice", async () => {
    const { addWordToNote } = await import("./notes");
    const { getVocab } = await import("@/content/vocabData");
    const bank = getVocab()[0];
    const n = await createNote({ title: "Bank", body: "" }, 1);
    await addWordToNote(n.id, { term: bank.term.toUpperCase(), translation: "" }, 2);
    await addWordToNote(n.id, { term: bank.term, translation: "" }, 3);
    expect((await getNotes())[0].words).toEqual([bank.id]);
  });

  it("needs a translation for a word that is not in the bank", async () => {
    const { addWordToNote } = await import("./notes");
    const n = await createNote({ title: "X", body: "" }, 1);
    expect((await addWordToNote(n.id, { term: "zzqx", translation: " " }, 2)).ok).toBe(false);
    expect((await getNotes())[0].words ?? []).toEqual([]);
  });

  it("removes a word from the note and the words sync", async () => {
    const { addWordToNote, removeWordFromNote } = await import("./notes");
    const n = await createNote({ title: "X", body: "" }, 1);
    await addWordToNote(n.id, { term: "zzqx", translation: "algo" }, 2);
    const id = (await getNotes())[0].words![0];
    await removeWordFromNote(n.id, id, 3);
    expect((await getNotes())[0].words).toEqual([]);
    expect(syncNotesBodySchema.safeParse({ notes: [{ ...(await getNotes())[0], words: [id] }], since: 0 }).success).toBe(true);
  });
});
