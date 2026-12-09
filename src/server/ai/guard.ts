import "server-only";
import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { aiConfig } from "./config";
import { aiError } from "./model";
import { consumeAi, refundAi, type Query } from "./usage";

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

/**
 * Tracks the calls one request has counted (the guard's, plus retries and the fallback):
 * `extra` asks for one more, `refund` gives them all back when the request fails.
 */
export function requestCalls(userId: string) {
  let counted = 1;
  return {
    extra: async () => {
      const ok = await allowExtraCall(userId);
      if (ok) counted++;
      return ok;
    },
    refund: async () => {
      const n = counted;
      counted = 0;
      try {
        await refundAi(dbQuery, userId, Date.now(), n);
      } catch (e) {
        console.error("ai refund:", e instanceof Error ? e.message : e);
      }
    },
  };
}
