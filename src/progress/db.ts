import Dexie, { type EntityTable } from "dexie";
import type { Attempt } from "./attempts";
import type { MockResult } from "./mocks";
import type { ContentReport, CustomWord, DeckCard, VocabReview } from "@/vocab/deck";
import type { PrefRow } from "@/vocab/prefs";
import type { WritingAttempt } from "@/writing/attempts";
import type { AiChat } from "@/ai/chats";
import type { ExtraExample } from "@/vocab/extraExamples";
import type { Note } from "@/notes/notes";
import type { SpeakingAttempt } from "@/speaking/attempts";
import type { Removed } from "./removed";

export function newUid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export class EnglishDB extends Dexie {
  attempts!: EntityTable<Attempt, "id">;
  mocks!: EntityTable<MockResult, "id">;
  vocabCards!: EntityTable<DeckCard, "itemId">;
  vocabReviews!: EntityTable<VocabReview, "uid">;
  vocabCustom!: EntityTable<CustomWord, "id">;
  contentReports!: EntityTable<ContentReport, "uid">;
  prefs!: EntityTable<PrefRow, "key">;
  writingAttempts!: EntityTable<WritingAttempt, "uid">;
  aiChats!: EntityTable<AiChat, "id">;
  vocabExtraExamples!: EntityTable<ExtraExample, "uid">;
  notes!: EntityTable<Note, "id">;
  speakingAttempts!: EntityTable<SpeakingAttempt, "uid">;
  removed!: EntityTable<Removed, "uid">;

  constructor() {
    super("english");
    this.version(1).stores({ attempts: "++id, itemId, type, at" });
    // v2: identificador único por intento para sincronizar con la cuenta.
    this.version(2)
      .stores({ attempts: "++id, &uid, itemId, type, at" })
      .upgrade((tx) =>
        tx
          .table("attempts")
          .toCollection()
          .modify((a: Attempt) => {
            if (!a.uid) a.uid = newUid();
          }),
      );
    // v3: resultados de simulacros.
    this.version(3).stores({ mocks: "++id, &uid, kind, at" });
    // v4: vocabulario (mazo, repasos, palabras propias y avisos de errores).
    this.version(4).stores({
      vocabCards: "&itemId, card.due, removedAt",
      vocabReviews: "&uid, itemId, at",
      vocabCustom: "&id",
      contentReports: "&uid",
    });
    // v5: preferencias sincronizadas con la cuenta (filtros de práctica).
    this.version(5).stores({ prefs: "&key" });
    // v6: writings, assistant chats and saved AI examples.
    this.version(6).stores({ writingAttempts: "&uid, part, at", aiChats: "&id, updatedAt", vocabExtraExamples: "&uid, itemId" });
    // v7: personal notes.
    this.version(7).stores({ notes: "&id, updatedAt" });
    // v8: graded Speaking answers (no audio).
    this.version(8).stores({ speakingAttempts: "&uid, part, at" });
    // v9: results the user deleted (so the deletion syncs).
    this.version(9).stores({ removed: "&uid, kind" });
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
