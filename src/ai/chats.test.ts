import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { syncChatsBodySchema } from "@/server/syncSchema";
import {
  deleteChat,
  getChats,
  saveChat,
  syncChats,
  groupChats,
  matchesChat,
  pinChat,
  renameChat,
  MAX_CHATS,
  MAX_MESSAGES,
  type AiChat,
} from "./chats";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const chat = (id: string, n = 1): Omit<AiChat, "updatedAt" | "deletedAt"> => ({
  id,
  title: `Chat ${id}`,
  messages: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`,
    role: "user",
    parts: [{ type: "text", text: `hi ${i}` }],
  })),
});

function fakeServer(initial: AiChat[] = []) {
  const rows = new Map(initial.map((r) => [r.id, r]));
  const send = async (local: AiChat[], since: number) => {
    for (const r of local)
      if (r.updatedAt > (rows.get(r.id)?.updatedAt ?? -1)) rows.set(r.id, r);
    {
      const out = [...rows.values()].filter((r) => r.updatedAt > since);
      return {
        rows: out,
        cursor: Math.max(since, ...out.map((r) => r.updatedAt)),
      };
    }
  };
  return { rows, send };
}

describe("AI chats", () => {
  it("saveChat keeps the last 200 messages", async () => {
    await saveChat(chat("a", 250), 10);
    const [c] = await getChats();
    expect(c.messages).toHaveLength(MAX_MESSAGES);
    expect((c.messages[0] as { id: string }).id).toBe("m50");
  });

  it("keeps at most 100 live chats, dropping the oldest", async () => {
    for (let i = 0; i < MAX_CHATS + 3; i++)
      await saveChat(chat(`c${i}`), i + 1);
    const live = await getChats();
    expect(live).toHaveLength(MAX_CHATS);
    expect(live[0].id).toBe(`c${MAX_CHATS + 2}`);
    expect(live.some((c) => c.id === "c0")).toBe(false);
  });

  it("deleteChat hides the chat", async () => {
    await saveChat(chat("a"), 1);
    await deleteChat("a", 2);
    expect(await getChats()).toEqual([]);
  });

  it("remote chat wins only when newer", async () => {
    await saveChat({ ...chat("a"), title: "local" }, 100);
    await saveChat({ ...chat("b"), title: "local b" }, 100);
    const server = fakeServer([
      { ...chat("a"), title: "remote", updatedAt: 200, deletedAt: null },
      { ...chat("b"), title: "old remote b", updatedAt: 50, deletedAt: null },
    ]);
    expect((await syncChats(server.send)).ok).toBe(true);
    const byId = Object.fromEntries(
      (await getChats()).map((c) => [c.id, c.title]),
    );
    expect(byId).toEqual({ a: "remote", b: "local b" });
    expect(server.rows.get("b")?.title).toBe("local b");
  });

  it("a chat deleted on another device disappears here", async () => {
    await saveChat(chat("a"), 100);
    const server = fakeServer([
      { ...chat("a"), updatedAt: 200, deletedAt: 200 },
    ]);
    await syncChats(server.send);
    expect(await getChats()).toEqual([]);
  });

  it("the sync schema refuses more than 100 chats per request", () => {
    const row = { ...chat("a"), updatedAt: 1, deletedAt: null };
    expect(
      syncChatsBodySchema.safeParse({ chats: [row], since: 0 }).success,
    ).toBe(true);
    expect(
      syncChatsBodySchema.safeParse({ chats: Array(101).fill(row), since: 0 })
        .success,
    ).toBe(false);
  });
});

describe("organising the history", () => {
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
  const chat = (id: string, updatedAt: number, title = id, text = ""): AiChat => ({
    id,
    title,
    updatedAt,
    deletedAt: null,
    messages: [{ id: "m", role: "user", parts: [{ type: "text", text }] }],
  });
  const now = at(2026, 12, 11, 18);

  it("groups chats into Today, Yesterday, Last 7 days and Earlier, newest first, skipping empty groups", () => {
    const groups = groupChats(
      [chat("old", at(2026, 11, 1)), chat("today", at(2026, 12, 11, 9)), chat("week", at(2026, 12, 6)), chat("yday", at(2026, 12, 10, 23))],
      now,
    );
    expect(groups.map((g) => [g.label, g.chats.map((c) => c.id)])).toEqual([
      ["Today", ["today"]],
      ["Yesterday", ["yday"]],
      ["Last 7 days", ["week"]],
      ["Earlier", ["old"]],
    ]);
    expect(groupChats([chat("today", at(2026, 12, 11, 9))], now).map((g) => g.label)).toEqual(["Today"]);
  });

  it("search matches the title or what was said, ignoring case and accents", () => {
    const c = chat("a", now, "Phrasal verbs", "¿Qué diferencia hay entre put off y postpone?");
    expect(matchesChat(c, "")).toBe(true);
    expect(matchesChat(c, "PHRASAL")).toBe(true);
    expect(matchesChat(c, "que diferencia")).toBe(true);
    expect(matchesChat(c, "postpone")).toBe(true);
    expect(matchesChat(c, "inversion")).toBe(false);
  });
});

describe("pinned and renamed chats", () => {
  const msg = (text: string) => [{ id: "m", role: "user", parts: [{ type: "text", text }] }];

  it("a pinned chat goes in a Pinned group at the top, whatever its date", () => {
    const now = new Date(2026, 11, 11, 18).getTime();
    const c = (id: string, updatedAt: number, pinned?: boolean): AiChat => ({ id, title: id, messages: [], updatedAt, deletedAt: null, pinned });
    const groups = groupChats([c("new", now), c("old", now - 40 * 86_400_000, true)], now);
    expect(groups.map((g) => [g.label, g.chats.map((x) => x.id)])).toEqual([
      ["Pinned", ["old"]],
      ["Today", ["new"]],
    ]);
  });

  it("pinning and renaming are kept when the chat is saved again, and synced", async () => {
    await saveChat({ id: "a", title: "first question", messages: msg("first question") }, 1);
    await pinChat("a", true, 2);
    await renameChat("a", "  Inversion  ", 3);
    await saveChat({ id: "a", title: "first question", messages: msg("first question") }, 4);
    const [c] = await getChats();
    expect(c).toMatchObject({ title: "Inversion", pinned: true, customTitle: true, updatedAt: 4 });
    expect(syncChatsBodySchema.parse({ chats: [c], since: 0 }).chats[0]).toMatchObject({ pinned: true, customTitle: true });
  });

  it("pinned chats are never removed to make room for new ones", async () => {
    await saveChat({ id: "keep", title: "keep", messages: msg("keep") }, 1);
    await pinChat("keep", true, 2);
    for (let i = 0; i < MAX_CHATS; i++) await saveChat({ id: `c${i}`, title: `c${i}`, messages: msg("x") }, 10 + i);
    expect((await getChats()).some((c) => c.id === "keep")).toBe(true);
  });
});
