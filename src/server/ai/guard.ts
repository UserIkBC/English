import "server-only";
import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { aiConfig } from "./config";
import { aiError } from "./model";
import { consumeAi, type Query } from "./usage";

export type AiGuard = { ok: true; userId: string } | { ok: false; response: Response };

export const dbQuery: Query = (sql, params) => pool.query(sql, params);

/** Session, key and daily limit, in that order. A pass counts one AI call. */
export async function aiGuard(): Promise<AiGuard> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, response: aiError("auth") };
  const cfg = aiConfig();
  if (!cfg.configured) return { ok: false, response: aiError("config") };
  const r = await consumeAi(dbQuery, session.user.id, Date.now(), cfg.dailyLimit);
  if (!r.ok) return { ok: false, response: aiError("limit") };
  return { ok: true, userId: session.user.id };
}

/** Counts one more call (a retry or the fallback model) for this user. */
export async function allowExtraCall(userId: string): Promise<boolean> {
  return (await consumeAi(dbQuery, userId, Date.now(), aiConfig().dailyLimit)).ok;
}
