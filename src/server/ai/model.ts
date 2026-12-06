import "server-only";
import { aiConfig } from "./config";

type Obj = { statusCode?: unknown; lastError?: unknown; cause?: unknown; message?: unknown };

/** True for Google's "quota exhausted" answer, however the SDK wraps it. */
export function isQuotaError(e: unknown, depth = 0): boolean {
  if (!e || typeof e !== "object" || depth > 4) return false;
  const o = e as Obj;
  if (o.statusCode === 429) return true;
  if (typeof o.message === "string" && /RESOURCE_EXHAUSTED/i.test(o.message)) return true;
  return isQuotaError(o.lastError, depth + 1) || isQuotaError(o.cause, depth + 1);
}

/** Runs with the main model; on a quota error, once more with the fallback model if another call is allowed. */
export async function withFallback<T>(
  run: (modelId: string) => Promise<T>,
  onExtraCall: () => Promise<boolean>,
  cfg: { model: string; fallbackModel: string } = aiConfig(),
): Promise<T> {
  try {
    return await run(cfg.model);
  } catch (e) {
    if (!isQuotaError(e) || cfg.fallbackModel === cfg.model || !(await onExtraCall())) throw e;
    return run(cfg.fallbackModel);
  }
}

const ERRORS = {
  auth: [401, "Sign in to use AI."],
  config: [503, "AI not configured."],
  limit: [429, "Daily AI limit reached — try again tomorrow."],
  "google-limit": [429, "Daily AI limit reached — try again tomorrow."],
  failed: [502, "Couldn't get feedback, try again."],
} as const;

export type AiErrorKind = keyof typeof ERRORS;

export function aiError(kind: AiErrorKind): Response {
  const [status, error] = ERRORS[kind];
  return Response.json({ error, kind }, { status });
}
