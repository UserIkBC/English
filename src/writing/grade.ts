import { aiUsed } from "@/ai/useAiStatus";
import type { WritingFeedback } from "./feedback";

export type GradeResult = { ok: true; feedback: WritingFeedback } | { ok: false; message: string };

const FAILED = "Couldn't get feedback, try again.";

/** Asks the server to grade a writing. Never throws: failures come back as a message to show. */
export async function requestFeedback(promptId: string, text: string): Promise<GradeResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, message: "Offline." };
  try {
    const res = await fetch("/api/ai/grade-writing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promptId, text }),
    });
    const body = (await res.json().catch(() => null)) as (WritingFeedback & { error?: string }) | null;
    aiUsed();
    if (!res.ok || !body) return { ok: false, message: body?.error ?? FAILED };
    return { ok: true, feedback: body };
  } catch {
    return { ok: false, message: FAILED };
  }
}
