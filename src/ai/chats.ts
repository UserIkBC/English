import { getDb } from "@/progress/db";
import { rowSender, syncRows, type SendRowsFn } from "@/progress/rowSync";
import { chatRowSchema } from "@/server/syncSchema";

/** An assistant conversation. `messages` are the AI SDK's UI messages, stored as they are. */
export type AiChat = { id: string; title: string; messages: unknown[]; updatedAt: number; deletedAt: number | null };

export const AI_CHATS_CHANGED = "english:ai-chats-changed";
export const MAX_CHATS = 100;
export const MAX_MESSAGES = 200;
/** Deleted chats kept as tombstones so the deletion reaches other devices. */
const MAX_TOMBSTONES = 100;

const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AI_CHATS_CHANGED));
};

/** Saves a chat (last 200 messages). Beyond 100 live chats the oldest are deleted. */
export async function saveChat(chat: Omit<AiChat, "updatedAt" | "deletedAt">, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.transaction("rw", db.aiChats, async () => {
    await db.aiChats.put({ ...chat, messages: chat.messages.slice(-MAX_MESSAGES), updatedAt: now, deletedAt: null });
    const live = (await db.aiChats.toArray()).filter((c) => c.deletedAt === null).sort((a, b) => b.updatedAt - a.updatedAt);
    for (const old of live.slice(MAX_CHATS)) await db.aiChats.put({ ...old, messages: [], deletedAt: now, updatedAt: now });
    const dead = (await db.aiChats.toArray()).filter((c) => c.deletedAt !== null).sort((a, b) => b.updatedAt - a.updatedAt);
    await db.aiChats.bulkDelete(dead.slice(MAX_TOMBSTONES).map((c) => c.id));
  });
  changed();
}

export async function deleteChat(id: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  const c = await db?.aiChats.get(id);
  if (!db || !c) return;
  await db.aiChats.put({ ...c, messages: [], deletedAt: now, updatedAt: now });
  changed();
}

/** Live chats, most recent first. */
export async function getChats(): Promise<AiChat[]> {
  const db = await getDb();
  if (!db) return [];
  return (await db.aiChats.toArray()).filter((c) => c.deletedAt === null).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function syncChats(send: SendRowsFn<AiChat>): Promise<{ ok: boolean }> {
  const db = await getDb();
  if (!db) return { ok: false };
  const r = await syncRows({
    key: "ai-chats-sync",
    local: await db.aiChats.toArray(),
    idOf: (c) => c.id,
    send,
    put: async (rows) => {
      await db.aiChats.bulkPut(rows);
      changed();
    },
    valid: (c) => chatRowSchema.safeParse(c).success,
  });
  return { ok: r.ok };
}

export const sendChatsToServer = rowSender<AiChat>("/api/sync/ai-chats", "chats");
