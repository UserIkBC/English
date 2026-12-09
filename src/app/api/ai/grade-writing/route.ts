import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getWritingPrompt } from "@/content/load";
import { gradeWriting } from "@/server/ai/gradeWriting";
import { aiGuard, requestCalls } from "@/server/ai/guard";
import { aiError, failureKind, withFallback } from "@/server/ai/model";

const body = z.object({ promptId: z.string().min(1).max(80), text: z.string().trim().min(1).max(4000) });

/** Grades one writing. Each call to Google counts towards the daily limit. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });
  const prompt = getWritingPrompt(parsed.data.promptId);
  if (!prompt) return Response.json({ error: "Unknown prompt" }, { status: 400 });

  const calls = requestCalls(guard.userId);
  const extra = calls.extra;
  try {
    const feedback = await withFallback(
      (modelId) => gradeWriting({ model: google(modelId), prompt, text: parsed.data.text, onRetry: extra }),
      extra,
    );
    return Response.json(feedback);
  } catch (e) {
    console.error("ai/grade-writing:", e instanceof Error ? e.message : e);
    await calls.refund();
    return aiError(failureKind(e));
  }
}
