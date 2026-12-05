import Dexie, { type EntityTable } from "dexie";
import type { Attempt } from "./attempts";

export class EnglishDB extends Dexie {
  attempts!: EntityTable<Attempt, "id">;

  constructor() {
    super("english");
    this.version(1).stores({ attempts: "++id, itemId, type, at" });
  }
}

let db: EnglishDB | null = null;
let available: Promise<boolean> | null = null;

/** Devuelve la base de datos si IndexedDB funciona en este navegador; si no, null. */
export async function getDb(): Promise<EnglishDB | null> {
  if (!available) {
    available = (async () => {
      if (typeof indexedDB === "undefined") return false;
      try {
        db = new EnglishDB();
        await db.open();
        return true;
      } catch {
        db = null;
        return false;
      }
    })();
  }
  return (await available) ? db : null;
}

export async function resetDb() {
  if (db) {
    await db.delete();
    db.close();
  }
  db = null;
  available = null;
}
