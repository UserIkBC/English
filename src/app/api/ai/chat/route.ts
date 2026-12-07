import { google } from "@ai-sdk/google";
import { createUIMessageStreamResponse, toUIMessageStream } from "ai";
import { AI_TOOLS } from "@/ai/tools";
import { chatRequestSchema, firstWords, runChat } from "@/server/ai/chat";
import { aiGuard, allowExtraCall } from "@/server/ai/guard";
import { aiError, failureKind, isQuotaError, withFallback } from "@/server/ai/model";

// Up to 25 s for each model's first words, then the answer itself.
export const maxDuration = 120;

/** The assistant. Each request (and a fallback call) counts towards the daily AI limit. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;

  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });
  const { messages, screen } = parsed.data;

  try {
    const stream = await withFallback(
      (modelId) => firstWords(async (abortSignal) => (await runChat({ model: google(modelId), messages, screen, abortSignal })).stream),
      () => allowExtraCall(guard.userId),
    );
    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream,
        tools: AI_TOOLS,
        onError: (e) => (console.error("ai/chat stream:", e instanceof Error ? e.message : e), isQuotaError(e) ? "Daily AI limit reached — try again tomorrow." : "Couldn't get an answer, try again."),
      }),
    });
  } catch (e) {
    console.error("ai/chat:", e instanceof Error ? e.message : e);
    return aiError(failureKind(e));
  }
}
