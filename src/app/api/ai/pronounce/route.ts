import { google } from "@ai-sdk/google";
import { getPronunciationItem } from "@/content/pronunciation";
import { gradePronunciation } from "@/server/ai/gradePronunciation";
import { aiGuard, requestCalls } from "@/server/ai/guard";
import { aiError, failureKind, withFallback } from "@/server/ai/model";

/** A repetition lasts a few seconds; 20 s of 16 kHz mono WAV is about 640 KB. */
const MAX_BYTES = 1_000_000;

/** Compares one recorded repetition with its sentence (multipart: itemId, audio as WAV). Each call to Google counts. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;
  const calls = requestCalls(guard.userId);

  const form = await req.formData().catch(() => null);
  const itemId = form?.get("itemId");
  const audio = form?.get("audio");
  const item = typeof itemId === "string" ? getPronunciationItem(itemId) : undefined;
  if (!item || !(audio instanceof Blob) || audio.size < 1000 || audio.size > MAX_BYTES) {
    await calls.refund();
    return Response.json({ error: !item ? "Unknown sentence" : "The recording is empty or too long" }, { status: 400 });
  }
  const bytes = new Uint8Array(await audio.arrayBuffer());
  try {
    const feedback = await withFallback((modelId) => gradePronunciation({ model: google(modelId), item, audio: bytes, onRetry: calls.extra }), calls.extra);
    return Response.json(feedback);
  } catch (e) {
    console.error("ai/pronounce:", e instanceof Error ? e.message : e);
    await calls.refund();
    return aiError(failureKind(e));
  }
}
