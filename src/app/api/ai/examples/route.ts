import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getVocabEntry } from "@/content/vocabData";
import { makeExamples } from "@/server/ai/examples";
import { aiGuard, allowExtraCall } from "@/server/ai/guard";
import { aiError, isQuotaError, withFallback } from "@/server/ai/model";

const body = z.object({ itemId: z.string().min(1).max(120) });

/** Three new example sentences for a bank word. Each call to Google counts towards the daily limit. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });
  const entry = getVocabEntry(parsed.data.itemId);
  if (!entry) return Response.json({ error: "Unknown word" }, { status: 400 });

  const extra = () => allowExtraCall(guard.userId);
  try {
    const sentences = await withFallback(
      (modelId) =>
        makeExamples({
          model: google(modelId),
          term: entry.term,
          translation: entry.translation,
          definition: entry.definition,
          existing: entry.examples,
          legal: entry.category === "legal",
          onRetry: extra,
        }),
      extra,
    );
    if (!sentences.length) return aiError("failed");
    return Response.json({ sentences });
  } catch (e) {
    console.error("ai/examples:", e instanceof Error ? e.message : e);
    return aiError(isQuotaError(e) ? "google-limit" : "failed");
  }
}
