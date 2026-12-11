import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "./db";
import { getAttempts, recordAttempt } from "./attempts";
import { createNote, getNotes, updateNote } from "@/notes/notes";
import { exportBackup, importBackup } from "./backup";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const attempt = { itemId: "r-mc-5-0001", type: "r-mc-5" as const, level: "C1" as const, correct: 4, total: 5, at: 100 };

describe("backup", () => {
  it("exports every table and the read stories, then restores them on an empty device", async () => {
    await recordAttempt(attempt);
    await createNote({ title: "Linkers", body: "however, whereas" }, 1);
    localStorage.setItem("english:read-stories", JSON.stringify(["s-the-lighthouse"]));
    const file = await exportBackup(500);
    expect(file.app).toBe("english");
    expect(file.exportedAt).toBe(500);

    localStorage.clear();
    await resetDb();
    await Dexie.delete("english");

    const result = await importBackup(JSON.parse(JSON.stringify(file)));
    expect(result.ok).toBe(true);
    expect((await getAttempts()).map((a) => a.correct)).toEqual([4]);
    expect((await getNotes()).map((n) => n.title)).toEqual(["Linkers"]);
    expect(JSON.parse(localStorage.getItem("english:read-stories") ?? "[]")).toEqual(["s-the-lighthouse"]);
  });

  it("merges without duplicating and keeps the newer version of an edited row", async () => {
    await recordAttempt(attempt);
    const note = await createNote({ title: "Old title", body: "" }, 1);
    const file = await exportBackup(10);
    await updateNote(note.id, { title: "Newer title" }, 5);

    const result = await importBackup(file);
    expect(result.ok).toBe(true);
    expect(await getAttempts()).toHaveLength(1);
    expect((await getNotes()).map((n) => n.title)).toEqual(["Newer title"]);
  });

  it("marks restored rows to be sent to the account again", async () => {
    localStorage.setItem("notes-sync:sent", "999");
    await createNote({ title: "A", body: "" }, 1);
    await importBackup(await exportBackup(2));
    expect(localStorage.getItem("notes-sync:sent")).toBeNull();
  });

  it("rejects a file that is not a backup of this app", async () => {
    expect((await importBackup({ hello: "world" })).ok).toBe(false);
    expect((await importBackup({ app: "english", version: 1, tables: { attempts: "nope" } })).ok).toBe(false);
    const db = await getDb();
    expect(await db!.attempts.count()).toBe(0);
  });
});

describe("backup and deleted results", () => {
  it("restoring an older backup does not bring back a result you deleted", async () => {
    const { removeResults } = await import("./removed");
    await recordAttempt(attempt);
    const file = await exportBackup(10);
    const uid = (await getAttempts())[0].uid!;
    await removeResults([{ kind: "attempt", uid }], 20);
    await importBackup(file);
    expect(await getAttempts()).toEqual([]);
  });
});
