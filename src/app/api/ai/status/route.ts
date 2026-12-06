import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { aiConfig } from "@/server/ai/config";
import { dbQuery } from "@/server/ai/guard";
import { usedToday } from "@/server/ai/usage";

/** Whether AI can be used right now, and today's count. Never calls the model. */
export async function GET() {
  const cfg = aiConfig();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ signedIn: false, configured: cfg.configured, used: 0, limit: cfg.dailyLimit });
  const used = await usedToday(dbQuery, session.user.id, Date.now());
  return Response.json({ signedIn: true, configured: cfg.configured, used, limit: cfg.dailyLimit });
}
