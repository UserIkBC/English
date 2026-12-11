import { google } from "@ai-sdk/google";
import { getSpeakingItem } from "@/content/load";
import { gradeSpeaking } from "@/server/ai/gradeSpeaking";
import { aiGuard, requestCalls } from "@/server/ai/guard";
import { aiError, failureKind, withFallback } from "@/server/ai/model";
import { RECORD_SECONDS } from "@/speaking/task";

/** Under Vercel's 4.5 MB request limit; the longest recording (100 s of 16 kHz mono WAV) is about 3.2 MB. */
const MAX_BYTES = 4_000_000;

/** Grades one recorded Speaking answer (multipart: itemId, seconds, audio as WAV). Each call to Google counts. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;
  const calls = requestCalls(guard.userId);

  const form = await req.formData().catch(() => null);
  const itemId = form?.get("itemId");
  const audio = form?.get("audio");
  const seconds = Number(form?.get("seconds"));
  const item = typeof itemId === "string" ? getSpeakingItem(itemId) : undefined;
  const bad = async (error: string) => {
    await calls.refund();
    return Response.json({ error }, { status: 400 });
  };
  if (!item) return bad("Unknown task");
  if (!(audio instanceof Blob) || audio.size < 1000 || audio.size > MAX_BYTES) return bad("The recording is empty or too long");
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > RECORD_SECONDS[item.part] + 5) return bad("The recording is too long");

  const bytes = new Uint8Array(await audio.arrayBuffer());
  try {
    const feedback = await withFallback(
      (modelId) => gradeSpeaking({ model: google(modelId), item, audio: bytes, seconds, onRetry: calls.extra }),
      calls.extra,
    );
    return Response.json(feedback);
  } catch (e) {
    console.error("ai/grade-speaking:", e instanceof Error ? e.message : e);
    await calls.refund();
    return aiError(failureKind(e));
  }
}
